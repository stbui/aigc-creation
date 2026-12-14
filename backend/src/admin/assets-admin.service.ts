import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppError } from '../common/app.exception';
import {
  normalizeBatchIds,
  runBatch,
  type BatchItemResult,
  type BatchSummary,
} from '../common/batch';
import { StorageService } from '../storage/storage.service';
import { AssetUrlService } from '../storage/asset-url.service';
import { buildPage, paginate, type PageQueryInput, type PageResult } from '../common/dto/page-query.dto';
import type { StorageBackend } from '../storage/storage.contract';

/** 素材列表查询入参（HTTP 层传 AssetListQueryInput，结构兼容） */
export interface AssetListQueryInput extends PageQueryInput {
  keyword?: string;
  kind?: string;
  capability?: string;
  status?: string;
  ownerId?: string;
  email?: string;
  projectId?: string;
  backend?: StorageBackend;
  from?: Date;
  to?: Date;
}

import {
  detachAssetFromTasks,
  orderedOutputIds,
  taskOutputReferenceWhere,
} from '../assets/task-output-links';
import {
  describeGeneration,
  type AssetGenerationInfo,
} from './asset-generation-info';

/** 素材管理 (admin-prd.md §3.4 B-21~B-27) */
@Injectable()
export class AdminAssetsService {
  private readonly logger = new Logger(AdminAssetsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly assetUrls: AssetUrlService,
  ) {}

  // ── 素材 (B-23~B-27) ───────────────────────────────────────────────

  /**
   * 素材列表 (B-23/B-24)。
   *
   * 与用户端不同: **不过滤 status** —— 管理端必须能看到已下架素材,
   * 否则运营找不到"我下架过的东西在哪"。
   */
  async list(query: AssetListQueryInput): Promise<PageResult<unknown>> {
    const page = buildPage(query, ['createdAt', 'sizeBytes'], 'createdAt:desc');
    const where = this.listWhere(query);

    const [items, total] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        skip: page.skip,
        take: page.take,
        orderBy: page.orderBy,
        select: {
          id: true,
          kind: true,
          capability: true,
          width: true,
          height: true,
          format: true,
          sizeBytes: true,
          status: true,
          sourceUrl: true,
          storageBackend: true,
          storageKey: true,
          ownerId: true,
          projectId: true,
          createdAt: true,
          owner: { select: { id: true, email: true } },
          project: { select: { id: true, name: true } },
        },
      }),
      this.prisma.asset.count({ where }),
    ]);

    const generationById = await this.generationInfoOf(items);

    return paginate(
      await Promise.all(
        items.map(async (a) => ({
          id: a.id,
          kind: a.kind,
          capability: a.capability,
          width: a.width,
          height: a.height,
          format: a.format,
          sizeBytes: a.sizeBytes,
          status: a.status,
          // 云端素材按 storageKey 重签，库里那条预签名地址会过期
          sourceUrl: await this.assetUrls.url(a),
          // 列表网格只要 320px 缩略图；云端由图片处理参数下发，本地由 ?w= 中间件生成
          thumbUrl: await this.assetUrls.thumb(a, 320),
          storageBackend: a.storageBackend,
          storageKey: a.storageKey,
          ownerId: a.ownerId,
          ownerEmail: a.owner.email,
          projectId: a.projectId,
          projectName: a.project.name,
          createdAt: a.createdAt,
          generation: generationById.get(a.id) ?? null,
        })),
      ),
      total,
      page,
    );
  }

  /**
   * 按素材反查产出任务，汇总「提示词 / 模型 / 比例 / 画质」。
   *
   * 一页最多 60 张图，逐张查任务会打出 N+1；这里用一次 `OR` 粗筛
   * （`outputAssetId` 等值 + `outputAssetIds` 包含）再在内存里按
   * `orderedOutputIds` 精确配对 —— JSON 数组没有外键，SQL 层无法直接 join。
   *
   * 同一素材被多个任务引用时取**最近创建**的一条：重试会新建任务，
   * 历史任务上的参数才是最终交付那份结果的来源。
   */
  private async generationInfoOf(
    items: Array<{ id: string; kind: string }>,
  ): Promise<Map<string, AssetGenerationInfo>> {
    const ids = items.filter((a) => a.kind === 'generated').map((a) => a.id);
    if (ids.length === 0) return new Map();

    const tasks = await this.prisma.generationTask.findMany({
      where: { OR: ids.map((id) => taskOutputReferenceWhere(id)) },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        capability: true,
        params: true,
        inputAssetIds: true,
        outputAssetId: true,
        outputAssetIds: true,
        modelKey: true,
        channelModelId: true,
      },
    });
    if (tasks.length === 0) return new Map();

    const taskByAsset = new Map<string, (typeof tasks)[number]>();
    for (const task of tasks) {
      for (const assetId of orderedOutputIds(task.outputAssetId, task.outputAssetIds)) {
        if (!taskByAsset.has(assetId)) taskByAsset.set(assetId, task);
      }
    }

    const channelModelIds = [
      ...new Set(
        tasks
          .map((task) => task.channelModelId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const channelModels =
      channelModelIds.length > 0
        ? await this.prisma.channelModel.findMany({
            where: { id: { in: channelModelIds } },
            select: { id: true, displayName: true, modelKey: true },
          })
        : [];
    const modelById = new Map(channelModels.map((model) => [model.id, model]));

    const info = new Map<string, AssetGenerationInfo>();
    for (const [assetId, task] of taskByAsset) {
      const params = parseJsonObject(task.params);
      const refCount = parseJsonArray(task.inputAssetIds).length;
      const described = describeGeneration(task.capability, params, refCount);
      const model = task.channelModelId ? modelById.get(task.channelModelId) : undefined;
      info.set(assetId, {
        taskId: task.id,
        modelName: model?.displayName || model?.modelKey || task.modelKey || '—',
        modelKey: task.modelKey || model?.modelKey || null,
        ...described,
      });
    }
    return info;
  }

  /**
   * 批量下架 / 恢复 / 删除（B7）。
   *
   * 下架与恢复共用 {@link applyStatusBatch}：两次固定查询，仍逐条回结果。
   * 删除涉及事务与对象存储，单条成本高，只能逐条执行并逐条反馈。
   */
  async batchAction(ids: string[], action: 'hide' | 'show' | 'delete') {
    if (action === 'delete') {
      return runBatch(ids, (id) => this.remove(id));
    }
    return this.applyStatusBatch(ids, action === 'hide' ? 'hidden' : 'visible');
  }

  /** 列表 / 导出共用的素材筛选条件 */
  private listWhere(query: AssetListQueryInput): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    if (query.keyword) {
      where['OR'] = [{ id: { contains: query.keyword } }, { capability: { contains: query.keyword } }];
    }
    if (query.kind) where.kind = query.kind;
    if (query.capability) where.capability = query.capability;
    if (query.status) where.status = query.status;
    if (query.ownerId) where.ownerId = query.ownerId;
    // Email 为唯一索引，等值查询走索引；与任务页邮箱筛选同口径。
    if (query.email) where.owner = { email: query.email };
    if (query.projectId) where.projectId = query.projectId;
    if (query.backend) where.storageBackend = query.backend;

    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) createdAt['gte'] = query.from;
      if (query.to) createdAt['lte'] = query.to;
      where['createdAt'] = createdAt;
    }
    return where;
  }

  /** 素材统计: 按状态/后端/类型分组, 供列表页顶部展示 */
  async stats() {
    // 汇总与分组互不依赖，一次发完再拼装，避免统计面板串行等五个查询
    const [total, byStatus, byBackend, byKind, bytes] = await Promise.all([
      this.prisma.asset.count(),
      this.prisma.asset.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.asset.groupBy({ by: ['storageBackend'], _count: { _all: true } }),
      this.prisma.asset.groupBy({ by: ['kind'], _count: { _all: true } }),
      this.prisma.asset.aggregate({ _sum: { sizeBytes: true } }),
    ]);

    return {
      total,
      totalBytes: bytes._sum.sizeBytes ?? 0,
      totalMb: Math.round(((bytes._sum.sizeBytes ?? 0) / 1024 / 1024) * 100) / 100,
      byStatus: (() => {
        const m: Record<string, number> = {};
        for (const r of byStatus) m[r.status] = r._count._all;
        return m;
      })(),
      byBackend: (() => {
        const m: Record<string, number> = {};
        for (const r of byBackend) m[r.storageBackend] = r._count._all;
        return m;
      })(),
      byKind: (() => {
        const m: Record<string, number> = {};
        for (const r of byKind) m[r.kind] = r._count._all;
        return m;
      })(),
    };
  }

  /**
   * 下架 / 恢复 (B-26)。
   *
   * 下架只改 status, **文件与记录都保留** —— 误操作可恢复。
   * 删除 (B-27) 是另一个动作, 不可逆。
   */
  async setStatus(id: string, status: 'visible' | 'hidden') {
    const asset = await this.prisma.asset.findUnique({ where: { id } });
    if (!asset) throw new AppError(40400, '素材不存在', 404);
    await this.prisma.asset.update({ where: { id }, data: { status } });
    return { id, status };
  }

  /** 兼容旧入口的批量下架/恢复；逐条返回结果。 */
  async setStatusMany(ids: string[], status: 'visible' | 'hidden') {
    const summary = await this.applyStatusBatch(ids, status);
    return { ...summary, count: summary.succeeded, status };
  }

  /**
   * 批量改状态：固定两次查询，不按条目逐次往返。
   *
   * 逐条 `findUnique` + `update` 在 100 条时是 200 次往返；先查存在的 id
   * 再 `updateMany`，把往返压到 2 次，同时仍能逐条回出「哪条不存在」。
   */
  private async applyStatusBatch(
    ids: string[],
    status: 'visible' | 'hidden',
  ): Promise<BatchSummary<{ id: string; status: 'visible' | 'hidden' }>> {
    const list = normalizeBatchIds(ids);
    const existing = await this.prisma.asset.findMany({
      where: { id: { in: list } },
      select: { id: true },
    });
    const found = new Set(existing.map((asset) => asset.id));
    const targets = list.filter((id) => found.has(id));
    if (targets.length > 0) {
      await this.prisma.asset.updateMany({
        where: { id: { in: targets } },
        data: { status },
      });
    }

    const results: BatchItemResult<{ id: string; status: 'visible' | 'hidden' }>[] = list.map(
      (id) =>
        found.has(id)
          ? { id, ok: true, data: { id, status } }
          : { id, ok: false, message: '素材不存在' },
    );
    const succeeded = targets.length;
    return { total: list.length, succeeded, failed: list.length - succeeded, results };
  }

  /**
   * 删除素材 (B-27): 连带磁盘文件与产出任务。
   *
   * 文件删除按**写入时的后端**, 不能用当前默认后端 —— 否则切换过
   * 切换默认后端后老素材的云端文件永远删不掉。
   */
  async remove(id: string) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
      select: { id: true, storageKey: true, storageBackend: true },
    });
    if (!asset) throw new AppError(40400, '素材不存在', 404);

    const removedTasks = await this.prisma.$transaction(async (tx) => {
      const removedTasks = await detachAssetFromTasks(tx, id);
      await tx.asset.delete({ where: { id } });
      return removedTasks;
    });

    // 数据库提交后再清文件；失败不回滚，避免记录还在但文件已丢
    await this.deleteStoredAssets([asset]);

    return { id, removedTasks };
  }

  /** 删除前的连带影响预览, 供确认弹窗量化展示 */
  async impact(id: string) {
    const asset = await this.prisma.asset.findUnique({ where: { id } });
    if (!asset) throw new AppError(40400, '素材不存在', 404);
    const linkedTasks = await this.prisma.generationTask.findMany({
      where: taskOutputReferenceWhere(id),
      select: { id: true, outputAssetId: true, outputAssetIds: true },
    });
    const tasks = linkedTasks.filter((task) =>
      orderedOutputIds(task.outputAssetId, task.outputAssetIds).includes(id),
    ).length;
    return { sizeBytes: asset.sizeBytes, tasks, storageBackend: asset.storageBackend };
  }

  /** 文件删除是提交后的 best-effort；失败留孤儿文件，不制造坏记录。 */
  private async deleteStoredAssets(
    assets: Array<{ storageKey: string | null; storageBackend: string }>,
  ): Promise<void> {
    for (const asset of assets) {
      if (!asset.storageKey) continue;
      try {
        const provider = this.storage.get(
          (asset.storageBackend as StorageBackend) ?? 'local',
        );
        if (!provider) {
          this.logger.warn(
            `素材文件未删除：存储后端 ${asset.storageBackend} 未启用 (${asset.storageKey})`,
          );
          continue;
        }
        await provider.delete(asset.storageKey);
      } catch (error) {
        this.logger.warn(
          `素材文件删除失败，数据库记录已删除: ${asset.storageKey} — ${(error as Error).message}`,
        );
      }
    }
  }
}

/** 任务参数 JSON → 对象；历史脏数据按空对象处理，不让整页列表失败 */
function parseJsonObject(raw: string | null): Record<string, any> {
  try {
    const parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** 任务输入素材 JSON 数组；历史脏数据按空数组处理 */
function parseJsonArray(raw: string | null): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
