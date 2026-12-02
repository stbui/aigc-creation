import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AppError } from "../common/app.exception";
import { SettingsService } from "../common/settings.service";
import { SettingImageService } from "../common/setting-image.service";
import { StorageService } from "../storage/storage.service";
import { SecretCipher } from "../model/infra/secret-cipher";
import { inspectUploadedImage, verifyDecodableImage } from "../assets/image-validation";
import {
  SETTING_DEFS,
  SETTING_GROUP_LABELS,
  findSettingDef,
  validateSettingValue,
  type SettingDef,
  type SettingValue,
} from "../common/setting-defs";
import { canonicalAllowedTypes, unknownAllowedExts } from "../common/image-formats";

/**
 * 后台系统设置 —— 写路径。
 *
 * 读路径（业务侧读生效值）在 `common/settings.service.ts`；这里是**唯一**
 * 写 SystemSetting 表的地方。
 *
 * 三条设计约束，都来自实际踩过的坑：
 *
 * 1. **kv 提交**。`SETTING_DEFS` 是唯一事实源，写入按它校验白名单与类型，
 *    未知键直接 400。此前用 DTO 逐字段装饰器 + 驼峰↔点号映射表，
 *    「加一项设置要改 4 处」，任一处漏改就静默漂移。
 *
 * 2. **落库走事务**。此前逐条 `await`，第 3 条失败时前 2 条已持久化 ——
 *    页面报错说「保存失败」，配置却已生效，运营无从判断该重试还是回滚。
 *
 * 3. **能改回去**。`clears` 删掉 SystemSetting 行即回落代码默认值 ——
 *    此前只有 create/update，没有 delete，页面却在报告 `overridden`
 *    并渲染「已自定义」徽标：告诉运营这个值被改过，却不给他任何办法改回去。
 */
@Injectable()
export class AdminSettingsService {
  private readonly logger = new Logger(AdminSettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
    private readonly settingImages: SettingImageService,
    private readonly cipher: SecretCipher,
  ) {}

  /** 分组读取全部设置项 + 当前生效值 */
  async readAll() {
    const rows = await this.prisma.systemSetting.findMany();
    const byKey = new Map(rows.map((r) => [r.key, r]));

    const groups: Record<
      string,
      {
        key: string;
        label: string;
        items: Array<
          SettingDef & {
            value: SettingValue;
            overridden: boolean;
            updatedBy: string | null;
            updatedAt: string | null;
            previewUrl?: string | null;
            hasSecret?: boolean;
            secretMask?: string | null;
          }
        >;
      }
    > = {};

    for (const def of SETTING_DEFS) {
      const row = byKey.get(def.key);
      const overridden = row !== undefined;
      const groupKey = def.key.split(".")[0];
      const group = (groups[groupKey] ??= {
        key: groupKey,
        label: SETTING_GROUP_LABELS[def.group] ?? def.group,
        items: [],
      });
      let value = def.sensitive
        ? ""
        : overridden
          ? this.parseValue(row!.value, def)
          : def.default;
      let hasSecret: boolean | undefined;
      let secretMask: string | null | undefined;
      if (def.sensitive) {
        // 敏感项永远不返回明文。掩码只从服务端解密结果生成；密文损坏时
        // 仍展示固定占位，不能因为一条坏数据让整个设置页 500。
        hasSecret = overridden;
        secretMask = null;
        if (row) {
          try {
            secretMask = this.cipher.mask(this.cipher.decrypt(row.value));
          } catch {
            secretMask = "••••••••";
            this.logger.warn(`敏感设置解密失败，已隐藏明文: ${def.key}`);
          }
        }
      }
      group.items.push({
        ...def,
        value,
        overridden,
        updatedBy: row?.updatedBy ?? null,
        updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
        ...(def.control === "image-upload"
          ? { previewUrl: await this.settingImages.displayUrl(String(value ?? "")) }
          : {}),
        ...(def.sensitive ? { hasSecret, secretMask } : {}),
      });
    }

    return { groups: Object.values(groups) };
  }

  /**
   * 上传系统设置图片并返回可落库的稳定引用。
   *
   * 上传只负责把对象写入当前存储后端；运营仍需在设置页保存，才会把引用写入
   * SystemSetting。先写对象再保存是刻意的：取消设置不会留下指向不存在的对象。
   */
  async uploadImage(file?: Pick<Express.Multer.File, 'buffer' | 'originalname'>) {
    const buffer = file?.buffer;
    if (!buffer?.length) {
      throw new AppError(40001, "请选择要上传的图片", 400);
    }

    const limits = await this.settings.uploadLimits();
    const info = inspectUploadedImage(buffer, limits);
    await verifyDecodableImage(buffer, info);

    const provider = this.storage.getActive();
    const key = this.storage.buildKey("settings", info.ext);
    let stored = false;
    try {
      const object = await provider.put(key, buffer, info.mime);
      stored = true;
      const value = this.settingImages.toReference(provider.backend, key);
      const previewUrl = await this.settingImages.displayUrl(value);
      if (!previewUrl) {
        throw new AppError(50001, "图片已上传但预览地址生成失败", 500);
      }
      return {
        value,
        previewUrl,
        width: info.width,
        height: info.height,
        sizeBytes: object.sizeBytes,
      };
    } catch (error) {
      if (stored) await provider.delete(key).catch(() => undefined);
      throw error;
    }
  }

  /**
   * 批量写入 / 恢复默认。
   *
   * @param settings 要设置的键值对。键必须是 SETTING_DEFS 里的键
   * @param clears   要恢复默认的键：删除 SystemSetting 行 → 回落代码默认值
   * @param actor    操作人标识（写入 SystemSetting.updatedBy，供追溯）
   */
  async updateAll(
    settings: Record<string, unknown>,
    clears: string[] = [],
    actor?: string,
  ): Promise<{
    updated: string[];
    cleared: string[];
    changes: SettingChange[];
  }> {
    const entries = Object.entries(settings ?? {});
    const clearList = Array.from(new Set(clears ?? []));
    if (entries.length === 0 && clearList.length === 0) {
      throw new AppError(40001, "没有需要更新的设置项", 400);
    }

    // ── 先全部校验，一个不通过就整批拒绝 ────────────────────────────────
    // 部分成功会让运营误以为整批生效。校验必须覆盖清单项 ——
    // 否则「恢复一个不存在的键」会静默成功。
    const requested = entries.map(([key, value]) => {
      const def = findSettingDef(key);
      if (!def) throw new AppError(40001, `未知设置项: ${key}`, 400);
      if (def.readOnly)
        throw new AppError(40001, `${def.label} 为只读项, 不可修改`, 400);
      return { key, def, value: this.validate(def, value) };
    });

    /*
     * 敏感项留空代表「保持已保存的密钥不变」。前端本来就不应把空草稿提交上来，
     * 但管理 API 也必须独立成立：直接调用接口时，空串不能覆盖成空配置。
     */
    const normalized = requested
      .filter((entry) => !(entry.def.sensitive && entry.value === ""))
      .map((entry) => ({
        ...entry,
        storedValue: entry.def.sensitive
          ? this.cipher.encrypt(String(entry.value))
          : entry.value === null
            ? ""
            : String(entry.value),
      }));

    if (normalized.length === 0 && clearList.length === 0) {
      throw new AppError(40001, "没有需要更新的设置项", 400);
    }

    for (const key of clearList) {
      const def = findSettingDef(key);
      if (!def) throw new AppError(40001, `未知设置项: ${key}`, 400);
      if (def.readOnly)
        throw new AppError(40001, `${def.label} 为只读项, 不可修改`, 400);
    }

    // 同一键既在 settings 又在 clears 里 —— 以 clears 为准（恢复默认），
    // 但这是调用方的 bug，必须让调用方看见而不是静默择一。
    const overlap = normalized
      .filter((n) => clearList.includes(n.key))
      .map((n) => n.key);
    if (overlap.length > 0) {
      throw new AppError(
        40001,
        `同一设置项不能同时设置与恢复默认: ${overlap.join(", ")}`,
        400,
      );
    }

    // ── 记录改动前后的值（用于返回变更摘要） ───────────────────────────
    const before = await this.prisma.systemSetting.findMany({
      where: { key: { in: [...normalized.map((n) => n.key), ...clearList] } },
    });
    const beforeByKey = new Map(before.map((r) => [r.key, r]));

    // ── 事务落库 ───────────────────────────────────────────────────────
    const actorName = actor ?? "admin";
    const changes: SettingChange[] = [];

    /*
     * 数组事务一次提交：逐 key `await` 会让设置页保存产生 N 次串行往返，
     * 且中途失败时事务会长时间占着 SQLite 的唯一写者。
     * 变更摘要按输入顺序先算好，再交给 Prisma 批量执行。
     */
    const writes = normalized.map(({ key, def, value, storedValue }) => {
      const prev = beforeByKey.get(key);
      // 敏感项只展示配置状态，绝不把明文放进响应或日志。
      const prevValue = def.sensitive
        ? prev
          ? "已配置"
          : "未配置"
        : prev
          ? this.parseValue(prev.value, def)
          : def.default;

      const data = { value: storedValue, updatedBy: actorName };
      changes.push({
        key,
        label: def.label,
        before: prevValue,
        after: def.sensitive ? "已更新" : value,
        action: "update",
      });
      return this.prisma.systemSetting.upsert({
        where: { key },
        create: { key, ...data },
        update: data,
      });
    });

    const clearOps = clearList.map((key) => {
      const def = findSettingDef(key)!;
      const prev = beforeByKey.get(key);
      // 本来就是默认值 —— 无事可做，但要在变更摘要里如实体现
      const beforeValue = prev
        ? def.sensitive
          ? "已配置"
          : this.parseValue(prev.value, def)
        : def.sensitive
          ? "未配置"
          : def.default;
      changes.push({
        key,
        label: def.label,
        before: beforeValue,
        after: def.sensitive ? "已清除" : def.default,
        action: "clear",
      });
      // deleteMany 对不存在的 key 也是空操作，不必先判断 prev
      return this.prisma.systemSetting.deleteMany({ where: { key } });
    });

    await this.prisma.$transaction([...writes, ...clearOps]);

    // 写入即失效缓存，让新值立刻生效（不等 3s TTL）
    await this.settings.invalidate();

    this.logger.log(
      `设置变更 by ${actorName}: ${changes
        .map((c) => `${c.key} ${String(c.before)}→${String(c.after)}`)
        .join(", ")}`,
    );

    return {
      updated: normalized.map((n) => n.key),
      cleared: clearList,
      changes,
    };
  }

  /** 读取单个设置的有效值 (供后台内部消费) */
  async get<T = string | number | boolean>(key: string): Promise<T> {
    return this.settings.get<T>(key);
  }

  /** 仅供后台域内服务读取敏感设置，绝不经过控制器响应。 */
  async getSecret(key: string): Promise<string> {
    return this.settings.getSecret(key);
  }

  /**
   * 退款规则快照 (时间窗 / 可退比例 / 是否允许已消耗积分退款)。
   *
   * 退款接口在**提交那一刻**读取并冻结规则；这里转调公共 SettingsService，
   * 让调用方继续只依赖后台设置服务，不必同时注入两个服务。
   */
  async refundRules(): Promise<{
    windowDays: number;
    maxRatioBps: number;
    allowConsumedTask: boolean;
  }> {
    return this.settings.refundRules();
  }

  /**
   * 按 SettingDef 校验并归一化值。
   *
   * 与读路径共用 `validateSettingValue` —— 读写的合法性判断必须一致。
   */
  private validate(def: SettingDef, raw: unknown): SettingValue {
    if (def.key === "upload.allowedTypes") {
      // 允许类型是「后端认识的格式」的子集。写入一个后端不认识的格式
      // (如 gif) 会让页面显示「已允许 GIF」而上传依然被拒 —— 分叉。
      const unknown = unknownAllowedExts(String(raw ?? ""));
      if (unknown.length > 0) {
        throw new AppError(
          40001,
          `不支持的文件类型: ${unknown.join(", ")}（仅支持 jpg,jpeg,png,webp）`,
          400,
        );
      }
      // 落库前统一别名与顺序，避免 jpeg/jpg、重复值等写法让页面显示与实际
      // 生效格式不一致。空串与纯分隔符归一后也为空，必须拒绝。
      const canonical = canonicalAllowedTypes(String(raw ?? ""));
      if (!canonical) {
        throw new AppError(40001, "至少要允许一种文件类型", 400);
      }
      return validateSettingValue(def, canonical);
    }
    return validateSettingValue(def, raw);
  }

  /** 解析库里的字符串值为目标类型（坏值回落到代码默认值） */
  private parseValue(raw: string, def: SettingDef): SettingValue {
    try {
      return validateSettingValue(def, raw);
    } catch {
      return def.default;
    }
  }
}

/** 单项改动的前后对照 */
export interface SettingChange {
  key: string;
  label: string;
  before: SettingValue;
  after: SettingValue;
  /** update = 改为新值；clear = 恢复默认 */
  action: "update" | "clear";
}
