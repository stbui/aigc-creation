import { Injectable } from '@nestjs/common';
import { promises as fsp } from 'fs';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { AppError } from '../common/app.exception';
import { safeJsonOrObject } from '../common/text';
import { StorageService } from '../storage/storage.service';
import { AssetUrlService } from '../storage/asset-url.service';
import { resolveUploadsDir } from '../config/env-files';
import { SignedUrlService } from '../common/signed-url.service';
import { SettingsService } from '../common/settings.service';
import type { StorageBackend } from '../storage/storage.contract';
import { inspectUploadedImage } from './image-validation';
import { detachAssetFromTasks } from './task-output-links';

/**
 * `createOriginal` 只需要 multer 落盘后的四个字段。
 *
 * 类型从官方 `Express.Multer.File` 投影 (`@types/multer`), 不再手抄一份字段清单 ——
 * multer 换版本或改字段名时这里会跟着报错, 而不是静默漂移。
 */
export type UploadedFileMeta = Pick<
  Express.Multer.File,
  'filename' | 'originalname' | 'size' | 'mimetype'
>;

/**
 * 采集来源元数据 (浏览器扩展提交, 人类用户上传时省略)。
 *
 * 全部可选: 任一字段缺失或非法都按「未提供」落 null, 不影响上传本身 ——
 * 用户按下采集时意图是存图, 页面标题取不到不该让整次保存失败。
 */
export interface AssetSourceInput {
  sourceSite?: string;
  sourceTitle?: string;
  sourcePageUrl?: string;
}

/**
 * 用户端素材服务。
 *
 * 改造要点 (对应 admin-prd.md §3.4/ §3.17):
 *   1. **走存储抽象层**, 不再硬编码 join(cwd,'uploads',...) —— 接 S3/MinIO
 *      只需在后台切换默认后端, 本文件零改动。
 *   2. **写入时记录 storageBackend**: 切换默认后端后老素材仍从原后端读。
 *      不加这个字段, 切换后端会让全部历史素材404。
 *   3. **status='hidden' 对用户端不可见** (B-26 下架): 记录与文件保留,
 *      误下架可恢复 —— 删除不可逆, 两者必须区分。
 */
@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly assetUrls: AssetUrlService,
    private readonly signedUrl: SignedUrlService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * 给素材补上可访问的 `sourceUrl`、`signedUrl`、云端 `thumbUrl` 与解析后的 `aigc`。
   *
   * 云端素材的 `sourceUrl` 是写入时的预签名链接，过期后 OSS 返回 403；
   * 下发前按 `storageKey` 重新签名，前端拿到的才是此刻可用的地址。
   * 本地素材的 `/uploads/*` 由 `SignedUrlService` 的 HMAC 负责，`sourceUrl` 不变；
   * 签名未开启时 `signedUrl` 为 null，前端回落到 `sourceUrl`。
   */
  private async decorate<
    T extends {
      sourceUrl: string;
      ownerId: string;
      aigcMeta?: string | null;
      format?: string | null;
      storageBackend?: string | null;
      storageKey?: string | null;
    },
  >(asset: T) {
    const sourceUrl = await this.assetUrls.resolve(asset);
    return {
      ...asset,
      sourceUrl,
      signedUrl: this.signedUrl.sign(sourceUrl, { userId: asset.ownerId }),
      // 云端缩略图地址；本地为 null，前端按 `?w=` 自行拼接
      thumbUrl: await this.assetUrls.thumb(asset, 640, { userId: asset.ownerId }),
      aigc: safeJsonOrObject(asset.aigcMeta),
    };
  }

  async createOriginal(
    ownerId: string,
    projectId: string,
    file: UploadedFileMeta,
    source: AssetSourceInput = {},
  ) {
    const tempPath = join(resolveUploadsDir(), 'original', file.filename);
    let storedKey: string | null = null;
    let provider: ReturnType<StorageService['getActive']> | null = null;
    try {
      // multer 在进入 service 前已经把文件写到临时目录。项目校验也必须放进
      // try 内：否则非法/越权 projectId 会在 finally 之前抛错，反复请求可把
      // 磁盘堆满无主文件。清理范围必须覆盖“任何一次提前返回/失败”。
      if (!projectId) {
        throw new AppError(40001, 'projectId 必填', 400);
      }

      const project = await this.prisma.project.findFirst({
        where: { id: projectId, deletedAt: null },
      });
      if (!project || project.ownerId !== ownerId) {
        throw new AppError(40001, '项目不存在或无权限', 403);
      }

      /*
       * 上传链路**原样保存原始字节**（不解码、不重新编码），但必须先按字节校验。
       *
       * 客户端声明的 `mimetype` / `originalname` 完全可伪造：只信它们的话，
       * 一个 11MB PNG、`image/gif`、`text/plain` 或十几字节的伪 PNG 都能落库并
       * 进入建任务链路。multer 只挡部署硬上限（100MB），运营配置的真实上限
       * （默认 10MB）由这里按字节读取后校验。
       */
      const buf = await fsp.readFile(tempPath);
      // 每张图读取一次当前生效配置；运营保存后无需重启，下一次上传即采用新值。
      const info = inspectUploadedImage(buf, {
        maxBytes: (await this.settings.uploadLimits()).maxBytes,
      });

      provider = this.storage.getActive();
      // 扩展名与 content-type 都取文件头判定的真实格式，不沿用客户端声明。
      const key = this.storage.buildKey('original', info.ext);
      const contentType = info.mime;
      const stored = await provider.put(key, buf, contentType);
      storedKey = key;
      const url = await provider.url(key);

      // 返回值也要 decorate：上传成功后前端立刻用返回值渲染缩略图，
      // 少这一层会出现「刚传完的图 403，刷新列表又好了」的怪异现象。
      const created = await this.prisma.$transaction(async (tx) => {
        // 项目校验与素材落库必须在同一事务内：否则后台软删项目可能发生在
        // 两次查询之间，留下一个属于已删项目、却仍是 visible 的新素材。
        const activeProject = await tx.project.findFirst({
          where: { id: projectId, ownerId, deletedAt: null },
          select: { id: true },
        });
        if (!activeProject) {
          throw new AppError(40001, '项目不存在或无权限', 403);
        }
        return tx.asset.create({
          data: {
            projectId,
            ownerId,
            kind: 'original',
            sourceUrl: url,
            format: contentType,
            sizeBytes: stored.sizeBytes,
            width: info.width,
            height: info.height,
            storageBackend: provider.backend,
            storageKey: key,
            ...normalizeSource(source),
          },
        });
      });
      return this.decorate(created);
    } catch (error) {
      // 对象已写入但数据库失败时，删除对象避免留下无主文件；显式 best-effort，
      // 不覆盖原始错误（DB 错误才是调用方需要看到的根因）。
      if (storedKey && provider) await provider.delete(storedKey).catch(() => undefined);
      throw error;
    } finally {
      await fsp.unlink(tempPath).catch(() => undefined);
    }
  }

  /**
   * 素材库列表: kind / capability / 关键词 / 时间范围筛选与分页。
   *
   * 已下架素材不返回 (status='visible')。
   *
   * ## 关键词 (keyword) 搜什么
   *
   * ⚠️ **搜 sourceUrl 而不是文件名** —— 本项目素材表**没有原始文件名字段**:
   * `createOriginal` 存的是存储 key (`original/202610/xxx.jpg`), 原始文件名
   * 只在上传时经 multer 落在临时路径上, 没有入库。
   * 故按 sourceUrl 搜 = 按存储 key 里的可读片段搜 (含日期段与随机尾),
   * 能命中用户记忆中的文件名片段 (如 "套图") —— 是当前数据模型下**唯一可搜的字段**。
   *
   * 若日后要按原始文件名搜, 需给 Asset 加 `originalName` 字段 (schema 变更),
   * 而不是在这里假装能搜到不存在的字段。
   */
  async list(
    ownerId: string,
    query: {
      kind?: string;
      capability?: string;
      limit?: number;
      offset?: number;
      keyword?: string;
      /** 起始日期 (含当天 00:00) */
      from?: string;
      /** 截止日期 (含当天 23:59) */
      to?: string;
    } = {},
  ) {
    const where: Record<string, unknown> = {
      ownerId,
      status: 'visible',
      project: { deletedAt: null },
    };
    if (query.kind === 'original' || query.kind === 'generated') where.kind = query.kind;
    if (query.capability) where.capability = query.capability;

    const keyword = (query.keyword ?? '').trim();
    if (keyword) {
      // 部分匹配；PostgreSQL 用 ILIKE 语义时由 service 层显式选择，
      // 这里保持 contains 的默认大小写敏感匹配口径。
      where.sourceUrl = { contains: keyword };
    }

    // 时间范围: from/to 都是「日期」语义, 故两端都含当天整天。
    // ⚠️ 解析失败**不抛错** —— 宁可忽略这个筛选条件, 也不能让整个列表 500。
    const createdAt: Record<string, Date> = {};
    const from = parseDayStart(query.from);
    if (from) createdAt.gte = from;
    const to = parseDayEnd(query.to);
    if (to) createdAt.lte = to;
    if (Object.keys(createdAt).length > 0) where.createdAt = createdAt;

    const limit = Math.min(Math.max(Number(query.limit) || 60, 1), 200);
    const offset = Math.max(Number(query.offset) || 0, 0);

    const [items, total] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.asset.count({ where }),
    ]);

    return {
      items: await Promise.all(items.map((a) => this.decorate(a))),
      total,
      limit,
      offset,
    };
  }

  async getOne(ownerId: string, id: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id, ownerId, project: { deletedAt: null } },
    });
    if (!asset) {
      throw new AppError(40400, '素材不存在', 404);
    }
    return this.decorate(asset);
  }

  /**
   * 素材的**重签地址**：云端素材按当前存储配置重新生成预签名链接。
   *
   * 页面上停留过久后，下发时签的链接会过期（OSS 返回 Request has expired）。
   * 图片加载失败时按 id 调本接口换一次新地址；本地素材或云端存储不可用时
   * 返回 null，由调用方自行重试。
   */
  async refreshUrl(ownerId: string, id: string): Promise<{ url: string | null }> {
    const asset = await this.prisma.asset.findFirst({
      where: { id, ownerId, project: { deletedAt: null } },
    });
    if (!asset) {
      throw new AppError(40400, '素材不存在', 404);
    }
    return { url: await this.storage.readUrl(asset) };
  }

  /**
   * 删除素材 (连带产出它的任务与文件)。
   *
   * 删除顺序: 先查产出任务 → 事务里删任务与记录 → 再删文件。
   * 文件删除失败不回滚数据库: 记录已不存在比留垃圾文件更糟, 只记日志。
   */
  async remove(ownerId: string, id: string) {
    const asset = await this.prisma.asset.findUnique({ where: { id } });
    if (!asset || asset.ownerId !== ownerId) {
      throw new AppError(40400, '素材不存在', 404);
    }

    const removedTasks = await this.prisma.$transaction(async (tx) => {
      const count = await detachAssetFromTasks(tx, id);
      await tx.asset.delete({ where: { id } });
      return count;
    });

    // 按**写入时的后端**删除, 不能用当前默认后端
    if (asset.storageKey) {
      const p = this.storage.get((asset.storageBackend as StorageBackend) ?? 'local');
      await p?.delete(asset.storageKey);
      // 缩略图缓存也是磁盘垃圾: 原图删除后一并清掉所有尺寸变体
      await removeThumbnailCache(asset.storageKey).catch(() => undefined);
    }

    return { id, removedTasks };
  }

  /**
   * 批量移动素材到另一个项目 (分组)。
   *
   * 只改 `Asset.projectId` —— **不动 `GenerationTask.projectId`**: 任务是历史事实
   * (当时在哪个项目跑的、扣了多少积分), 素材归档到哪个分组是后续的组织行为,
   * 改任务归属会让历史记录说谎。
   *
   * 归属校验做两层: 目标项目必须属于调用者 (否则越权写), 素材按 `ownerId` 过滤后
   * 才更新; 不属于调用者的 id 不回 404 也不报错, 归入 `missing` 由调用方自行提示 ——
   * 批量语义下逐条失败逐个报错没有意义, 且 404/403 差异会泄露他人素材是否存在。
   */
  async moveToProject(ownerId: string, assetIds: string[], projectId: string) {
    const ids = [...new Set((assetIds ?? []).map((v) => String(v ?? '').trim()).filter(Boolean))];
    if (ids.length === 0) {
      throw new AppError(40001, '请选择要移动的素材', 400);
    }

    // 目标项目归属与素材归属互不依赖，并行取回
    const [project, owned] = await Promise.all([
      this.prisma.project.findFirst({
        where: { id: projectId, deletedAt: null },
      }),
      this.prisma.asset.findMany({
        where: { id: { in: ids }, ownerId },
        select: { id: true },
      }),
    ]);
    if (!project || project.ownerId !== ownerId) {
      throw new AppError(40001, '项目不存在或无权限', 403);
    }
    const movable = owned.map((a) => a.id);
    const ownedSet = new Set(movable);
    const missing = ids.filter((id) => !ownedSet.has(id));

    if (movable.length > 0) {
      await this.prisma.$transaction(async (tx) => {
        const activeProject = await tx.project.findFirst({
          where: { id: projectId, ownerId, deletedAt: null },
          select: { id: true },
        });
        if (!activeProject) {
          throw new AppError(40001, '项目不存在或无权限', 403);
        }
        await tx.asset.updateMany({
          where: { id: { in: movable }, ownerId },
          data: { projectId },
        });
      });
    }

    return { moved: movable.length, missing, projectId };
  }
}

/**
 * 归一化采集来源三字段。
 *
 * 非法值一律落 `null` 而不是抛错 (见 `AssetSourceInput` 说明): 长度超限截断、
 * `sourcePageUrl` 只接受 http/https (扩展可能把 `about:blank` / `chrome://`
 * 之类的页面地址带上来)。`sourceSite` 额外去掉 `www.` 前缀并转小写, 与扩展侧
 * 的命名保持一致, 便于按站点聚合。
 */
function normalizeSource(source: AssetSourceInput) {
  const site = clampText(source.sourceSite, 255);
  const title = clampText(source.sourceTitle, 500);
  const rawUrl = clampText(source.sourcePageUrl, 2048);

  let pageUrl: string | null = null;
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') pageUrl = parsed.toString();
    } catch {
      pageUrl = null;
    }
  }

  const normalizedSite = site
    ? site.replace(/^www\./i, '').toLowerCase() || null
    : pageUrl
      ? new URL(pageUrl).hostname.replace(/^www\./i, '').toLowerCase() || null
      : null;

  return {
    sourceSite: normalizedSite,
    sourceTitle: title,
    sourcePageUrl: pageUrl,
  };
}

/** 去首尾空白 + 按字符数截断; 空串视为未提供 */
function clampText(value: string | undefined, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

/**
 * 解析「日期」的起始时刻 (当天 00:00:00.000, 本地时区)。
 *
 * 接受 `YYYY-MM-DD` 与完整 ISO 串。解析失败返回 null —— 调用方据此**忽略**
 * 该筛选条件, 而不是让整个列表接口 500 (一个手滑的日期参数不该让用户看不了素材库)。
 */
function parseDayStart(raw?: string): Date | null {
  if (!raw) return null;
  const d = parseDateInput(raw);
  if (!d) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * 解析「日期」的结束时刻 (当天 23:59:59.999, 本地时区)。
 *
 * 与 parseDayStart 成对使用 —— 只设 lte 不设 gte 会把范围前的素材全捞进来。
 */
function parseDayEnd(raw?: string): Date | null {
  if (!raw) return null;
  const d = parseDateInput(raw);
  if (!d) return null;
  d.setHours(23, 59, 59, 999);
  return d;
}

/** 宽松的日期解析: 纯 `YYYY-MM-DD` 走本地时区, 其余交给 Date */
function parseDateInput(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t);
}

/**
 * 删除素材的缩略图缓存 (`<UPLOAD_DIR>/.thumbs/<w>x<h>/<key>.jpg`)。
 *
 * 缓存目录按尺寸分组, 删除时枚举现有尺寸子目录即可; 缺失就跳过 ——
 * 清理失败绝不回滚已经完成的素材删除。
 */
async function removeThumbnailCache(storageKey: string): Promise<void> {
  const root = join(resolveUploadsDir(), '.thumbs');
  const sizes = await fsp.readdir(root).catch(() => [] as string[]);
  await Promise.all(
    sizes.map((size) => fsp.unlink(join(root, size, `${storageKey}.jpg`)).catch(() => undefined)),
  );
}

/** 安全解析 aigcMeta JSON: 坏数据不该让素材列表整个 500 */
