import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { SecretCipher } from '../model/infra/secret-cipher';
import { AppError } from './app.exception';
import {
  SETTING_DEFS,
  findSettingDef,
  parseSettingValue,
  type SettingValue,
} from './setting-defs';
import { deploymentUploadMaxBytes } from './image-formats';

/**
 * 系统设置的运行时读取 —— **业务侧读设置值只走这里**。
 *
 * 放在 `common/` 而不是 `admin/`，是因为上传校验、移动端上传、生成链路
 * 都要读这些值；留在 admin 层会让业务模块反向依赖后台模块。
 *
 * 优先级链 (与模型通道配置同构):
 *   代码默认值 (setting-defs.ts)  →  DB 运行时覆盖 (SystemSetting 表)
 *
 * **为什么有缓存**: 上传校验在每次上传时都要读上限，生成任务创建也要读，
 * 每读一次就查一次库不可接受。缓存 3s 意味着「后台改完最多 3 秒生效」，
 * 这个延迟对运营完全可接受；后台写入后调 `invalidate()` 立即失效。
 * 与 `credit-price.service.ts` 一样走 `CacheModule` 的 `CACHE_MANAGER`。
 */
const CACHE_TTL_MS = 3000;
/**
 * 运行时快照刷新周期，与缓存 TTL 同源。
 *
 * `runtime()` 是同步读取，只有 `refresh()` 会更新静态快照；此前刷新完全依赖
 * 请求路径访问 `get()` / `snapshot()`，没有流量时后台开关（限流、槽位等待、
 * 缩略图预热等）不会按承诺的 3 秒生效。定时刷新把「调用方顺带触发」改成固定节拍。
 */
const RUNTIME_REFRESH_MS = CACHE_TTL_MS;
/** 整份设置的缓存键；值同时含原始值与修改人，读一次库覆盖全部键 */
const SETTINGS_CACHE_KEY = 'settings:snapshot';

interface SettingsSnapshot {
  /** key → 数据库原始值。敏感项必须保留密文，不能在这里提前解密或归一化。 */
  values: Map<string, string>;
  /** key → 上次修改的操作人，供设置页显示「上次由 X 改」 */
  actors: Map<string, { updatedBy: string | null; updatedAt: Date | null }>;
}

@Injectable()
export class SettingsService implements OnModuleInit, OnModuleDestroy {
  /** 最近一次数据库快照，供启动期已装配的模型组件同步读取热配置。 */
  private static runtimeValues = new Map<string, SettingValue>();
  private readonly logger = new Logger(SettingsService.name);
  /** 运行时快照的周期刷新定时器；未启动或已停止时为 null */
  private runtimeTimer: ReturnType<typeof setInterval> | null = null;
  /** 上一轮刷新未结束时跳过本轮，避免慢库上排起长队 */
  private refreshing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cipher: SecretCipher,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.refresh();
    this.startRuntimeRefresh();
  }

  onModuleDestroy(): void {
    if (this.runtimeTimer) clearInterval(this.runtimeTimer);
    this.runtimeTimer = null;
  }

  /**
   * 启动周期刷新，让 `runtime()` 不再依赖「有没有请求顺带刷新」。
   *
   * 定时器 `unref()`：脚本、测试与优雅停机不会被它挂住。
   */
  private startRuntimeRefresh(): void {
    if (this.runtimeTimer) return;
    this.runtimeTimer = setInterval(() => void this.refreshRuntime(), RUNTIME_REFRESH_MS);
    this.runtimeTimer.unref();
  }

  /** 刷新失败只告警：继续用上一份快照，不能在定时器里抛出未处理异常 */
  private async refreshRuntime(): Promise<void> {
    if (this.refreshing) return;
    this.refreshing = true;
    try {
      await this.refresh();
    } catch (error) {
      this.logger.warn(`运行时设置刷新失败，继续使用上一份快照: ${(error as Error).message}`);
    } finally {
      this.refreshing = false;
    }
  }

  /** 后台改设置后立即失效缓存。不调也能等 TTL，但改设置应即时生效 */
  async invalidate(): Promise<void> {
    await this.cache.del(SETTINGS_CACHE_KEY);
    await this.refresh();
  }

  /** 启动期装配的同步运行时配置读取入口；未加载时返回调用方默认值。 */
  static runtime<T extends SettingValue>(key: string, fallback: T): T {
    const value = SettingsService.runtimeValues.get(key);
    return (value === undefined ? fallback : value) as T;
  }

  /**
   * 站点公网地址（邮件、OAuth、支付回跳链接的基址），已去掉末尾斜杠。
   *
   * 这是唯一的读取入口：此前 auth / oauth / 通知 / 支付各自复制了一份
   * `runtime('system.webBase', ...).replace(/\/+$/, '')`，末尾斜杠处理还不一致。
   */
  static webBase(): string {
    const raw = SettingsService.runtime<string>('system.webBase', '');
    return (raw || 'http://localhost:5100').replace(/\/+$/, '');
  }

  /**
   * 读取单个设置的有效值。
   *
   * 未知键抛 404 —— 调用方传错键名时应当立刻暴露，而不是静默拿到 undefined
   * 然后在下游算出一个奇怪的值。
   */
  async get<T = SettingValue>(key: string): Promise<T> {
    const def = findSettingDef(key);
    if (!def) throw new AppError(40400, `未知设置项: ${key}`, 404);
    if (def.sensitive) return '' as T;

    const { values } = await this.snapshot();
    const raw = values.get(key);
    return (raw === undefined ? def.default : parseSettingValue(raw, def)) as T;
  }

  /**
   * 读取敏感设置的明文，仅供服务端基础设施使用。
   *
   * 普通 `get()` / `getAll()` 永远返回空串，避免设置页、调试日志或通用序列化
   * 意外把密钥带出去。解密失败只记键名并返回空串，让邮件等可选通道进入
   * 未配置状态；一条损坏的密文不能让整个设置页或业务接口 500。
   */
  async getSecret(key: string): Promise<string> {
    const def = findSettingDef(key);
    if (!def) throw new AppError(40400, `未知设置项: ${key}`, 404);
    if (!def.sensitive) throw new AppError(40001, `设置项不是敏感配置: ${key}`, 400);

    const { values } = await this.snapshot();
    const raw = values.get(key);
    if (!raw) return '';
    try {
      return this.cipher.decrypt(raw);
    } catch {
      this.logger.warn(`敏感设置解密失败，已忽略运行时值: ${key}`);
      return '';
    }
  }

  /** 读取数值型设置；值非法或显式留空时回落定义里的默认值 */
  async getNumber(key: string): Promise<number> {
    const def = findSettingDef(key);
    const fallback = typeof def?.default === 'number' ? def.default : 0;
    try {
      const v = await this.get<string | number | null>(key);
      if (v === null) return fallback;
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    } catch {
      return fallback;
    }
  }

  /** 读取可空数值型设置；显式留空返回 null，未知/坏值回落代码默认值 */
  async getNullableNumber(key: string): Promise<number | null> {
    const def = findSettingDef(key);
    const fallback = typeof def?.default === 'number' ? def.default : null;
    try {
      const v = await this.get<string | number | null>(key);
      if (v === null || v === '') return def?.nullable ? null : fallback;
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    } catch {
      return fallback;
    }
  }

  /** 读取布尔型设置 */
  async getBoolean(key: string): Promise<boolean> {
    const def = findSettingDef(key);
    const fallback = def?.default === true;
    try {
      const v = await this.get<string | boolean>(key);
      if (typeof v === 'boolean') return v;
      return v === 'true';
    } catch {
      return fallback;
    }
  }

  /** 一次性读全部设置项的生效值（含缓存） */
  async getAll(): Promise<Record<string, SettingValue>> {
    const { values } = await this.snapshot();
    const out: Record<string, SettingValue> = {};
    for (const def of SETTING_DEFS) {
      if (def.sensitive) {
        out[def.key] = '';
        continue;
      }
      const raw = values.get(def.key);
      out[def.key] = raw === undefined ? def.default : parseSettingValue(raw, def);
    }
    return out;
  }

  /**
   * 上传限制快照，供上传校验与公开配置接口共用。
   *
   * 数据库中的值可能被手工改坏；这里统一归一，并且始终以部署硬上限封顶。
   */
  async uploadLimits(): Promise<UploadLimits> {
    const rawMaxSizeMb = await this.getNumber('upload.maxSizeMb');
    const maxSizeMb = Math.min(Math.max(Math.round(rawMaxSizeMb), 1), 100);

    return {
      maxSizeMb,
      maxBytes: Math.min(maxSizeMb * 1024 * 1024, deploymentUploadMaxBytes()),
    };
  }

  /** 某项的最后修改人 / 修改时间 */
  async getMeta(key: string): Promise<{ updatedBy: string | null; updatedAt: Date | null }> {
    const { actors } = await this.snapshot();
    return actors.get(key) ?? { updatedBy: null, updatedAt: null };
  }

  /**
   * 退款规则快照。
   *
   * 三项一次读齐再交给调用方 —— 让服务层只负责「按规则判」，
   * 不必知道设置存在哪个表、键叫什么。规则在**提交那一刻**读取并冻结：
   * 运营在退款过程中改了设置，本次退款仍按提交时的规则判定。
   */
  async refundRules(): Promise<{
    windowDays: number;
    maxRatioBps: number;
    allowConsumedTask: boolean;
  }> {
    const [windowDays, maxRatioBps, allowConsumedTask] = await Promise.all([
      this.get<number>('refund.windowDays'),
      this.get<number>('refund.maxRatioBps'),
      this.get<boolean>('refund.allowConsumedTask'),
    ]);
    return { windowDays, maxRatioBps, allowConsumedTask };
  }

  /**
   * 支付基本规则快照。
   *
   * 金额设置以元展示，业务侧统一使用分；可空项表示“不限”。
   * 支付宝移动端当面付唤起允许部署环境变量强制开启（后台关闭时也可打开），
   * 便于灰度环境在不动数据库的前提下验证真实唤起链路。
   */
  async paymentRules(): Promise<PaymentRules> {
    const [
      enabled,
      productNamePrefix,
      productNameSuffix,
      minAmountYuan,
      maxAmountYuan,
      dailyLimitYuan,
      orderTtlMinutes,
      maxPendingOrders,
      cancelLimitEnabled,
      cancelWindowMode,
      cancelWindowSize,
      cancelWindowUnit,
      cancelLimitMax,
      loadBalancingStrategy,
      alipayMobilePrecreateDeepLink,
      helpImage,
      helpText,
    ] = await Promise.all([
      this.get<boolean>('payment.enabled'),
      this.get<string>('payment.productNamePrefix'),
      this.get<string>('payment.productNameSuffix'),
      this.getNumber('payment.minAmountYuan'),
      this.getNullableNumber('payment.maxAmountYuan'),
      this.getNullableNumber('payment.dailyLimitYuan'),
      this.getNumber('payment.orderTtlMinutes'),
      this.getNumber('payment.maxPendingOrders'),
      this.getBoolean('payment.cancelLimitEnabled'),
      this.get<string>('payment.cancelWindowMode'),
      this.getNumber('payment.cancelWindowSize'),
      this.get<string>('payment.cancelWindowUnit'),
      this.getNumber('payment.cancelLimitMax'),
      this.get<string>('payment.loadBalancingStrategy'),
      this.get<boolean>('payment.alipayMobilePrecreateDeepLink'),
      this.get<string>('payment.helpImage'),
      this.get<string>('payment.helpText'),
    ]);

    return {
      enabled,
      productNamePrefix,
      productNameSuffix,
      minAmountCents: yuanToCents(minAmountYuan) ?? 0,
      maxAmountCents: yuanToCents(maxAmountYuan),
      dailyLimitCents: yuanToCents(dailyLimitYuan),
      orderTtlMinutes: Math.max(1, Math.round(orderTtlMinutes)),
      maxPendingOrders: Math.max(1, Math.round(maxPendingOrders)),
      cancelLimitEnabled,
      cancelWindowMode: cancelWindowMode === 'fixed' ? 'fixed' : 'rolling',
      cancelWindowSize: Math.max(1, Math.round(cancelWindowSize)),
      cancelWindowUnit: cancelWindowUnit === 'hour' ? 'hour' : 'minute',
      cancelLimitMax: Math.max(1, Math.round(cancelLimitMax)),
      loadBalancingStrategy:
        loadBalancingStrategy === 'least-amount' ? 'least-amount' : 'round-robin',
      alipayMobilePrecreateDeepLink:
        alipayMobilePrecreateDeepLink,
      helpImage,
      helpText,
    };
  }

  /** 读取缓存快照；未命中时从库重建并写回 3 秒 TTL */
  private async snapshot(): Promise<SettingsSnapshot> {
    const cached = await this.cache.get<SettingsSnapshot>(SETTINGS_CACHE_KEY);
    if (cached !== undefined) return cached;
    return this.refresh();
  }

  /**
   * 刷新缓存：一次 findMany 覆盖全部设置项。
   *
   * 只取本模块定义的键 —— SystemSetting 表里还混着 `creditPrice.*`
   * （积分价有自己的缓存与键空间），全表扫进来再丢弃是白读。
   */
  private async refresh(): Promise<SettingsSnapshot> {
    const known = new Set(SETTING_DEFS.map((d) => d.key));
    const rows = await this.prisma.systemSetting.findMany();
    const values = new Map<string, string>();
    const actors = new Map<string, { updatedBy: string | null; updatedAt: Date | null }>();

    for (const row of rows) {
      if (!known.has(row.key)) continue;
      const def = findSettingDef(row.key);
      if (!def) continue;
      values.set(row.key, row.value);
      actors.set(row.key, { updatedBy: row.updatedBy, updatedAt: row.updatedAt });
    }

    const snapshot: SettingsSnapshot = { values, actors };
    for (const def of SETTING_DEFS) {
      if (def.sensitive) continue;
      const raw = values.get(def.key);
      SettingsService.runtimeValues.set(
        def.key,
        raw === undefined ? def.default : parseSettingValue(raw, def),
      );
    }
    await this.cache.set(SETTINGS_CACHE_KEY, snapshot, CACHE_TTL_MS);
    return snapshot;
  }
}

export interface UploadLimits {
  maxBytes: number;
  maxSizeMb: number;
}

export interface PaymentRules {
  enabled: boolean;
  productNamePrefix: string;
  productNameSuffix: string;
  minAmountCents: number;
  maxAmountCents: number | null;
  dailyLimitCents: number | null;
  orderTtlMinutes: number;
  maxPendingOrders: number;
  cancelLimitEnabled: boolean;
  cancelWindowMode: 'rolling' | 'fixed';
  cancelWindowSize: number;
  cancelWindowUnit: 'minute' | 'hour';
  cancelLimitMax: number;
  loadBalancingStrategy: 'round-robin' | 'least-amount';
  alipayMobilePrecreateDeepLink: boolean;
  helpImage: string;
  helpText: string;
}

function yuanToCents(yuan: number | null): number | null {
  return yuan === null ? null : Math.round(yuan * 100);
}
