import { Injectable, Logger } from '@nestjs/common';
import { Interval, Timeout } from '@nestjs/schedule';
import { BackupService } from './backup.service';
import { AdminSettingsService } from './settings.service';
import { CampaignService } from '../marketing/campaign.service';
import { InviteService } from '../marketing/invite.service';
import { OrderService } from '../orders/order.service';
import { CreditService } from '../credits/credit.service';
import { MembershipService } from '../membership/membership.service';
import { GenerateService } from '../generate/generate.service';
import { PaymentOrderService } from '../payments/payment-order.service';
import { AdminRetentionService } from './retention.service';
import { StorageCleanupService } from '../storage/storage-cleanup.service';

/** 调度检查间隔: 1 分钟（各任务再按自己的周期判定是否到期） */
const TICK_MS = 60 * 1000;
/** 首轮延迟: 等所有模块完成初始化, 避免与数据库首次连接竞争 */
const FIRST_TICK_DELAY_MS = 5_000;

/** 允许的备份频次 */
const ALLOWED_FREQUENCIES = [1, 7, 30] as const;

const SETTING_BACKUP_FREQUENCY = 'backup.frequencyDays';

/**
 * 备份与清理调度器。
 *
 * 触发由 `@nestjs/schedule` 负责（`@Timeout` 首轮 + `@Interval` 周期检查），
 * 任务本身仍按「轮询 + 到期判定」执行，而不是为每个任务各挂一个 cron：
 *   1. 本项目部署形态是单实例后端 (backend + PostgreSQL), 没有常驻进程保证;
 *   2. 固定时刻的 cron 在进程休眠/重启后会错过当次执行, 补跑逻辑反而更复杂;
 *   3. 轮询式实现的行为可预测, 且便于测试时手动触发。
 *
 * 判定"今天是否已备份": 比对当天已有 succeeded 记录, 已有则跳过 ——
 * 重复启动不会产生重复备份。
 */
/** 任务中文名, 后台展示用 */
const TASK_LABELS: Record<string, string> = {
  'order-expire': '订单超时关闭',
  'credit-expire': '积分到期回收',
  membership: '会员到期与月度积分',
  'credit-audit': '积分账实核对',
  backup: '数据备份',
  cleanup: '数据保留期清理',
  'campaign-expire': '活动到期收尾',
  'task-recover': '中断任务、会员与邀请奖励补发',
  'storage-cleanup': '存储孤儿文件重试',
};

interface TaskState {
  name: string;
  lastRunAt: Date | null;
  lastDurationMs: number | null;
  lastSuccess: boolean | null;
  lastError: string | null;
  /** 连续失败次数。> 0 说明任务已挂, 需要人介入 */
  consecutiveFailures: number;
  totalRuns: number;
}

/**
 * ⚠ 必须带 @Injectable(): Nest 依赖 `design:paramtypes` 反射元数据来解析构造函数参数。
 * 类上漏掉这个装饰器时 TS **不会报错**(isolatedModules 下装饰器元信息丢失也不提示),
 * 但运行时所有注入都会是 undefined —— 表现为 `Cannot read properties of undefined`。
 */
@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private running = false;
  /**
   * 任务执行状态。
   *
   * ⚠ **放内存而非 DB**: 这类运行时指标每秒都在变, 落库会把
   * 「最近的调度状态」和「需要长期留存的任务结果」混为一谈。
   * 需要长期留痕的任务自身会写表(如 CleanupLog)。
   */
  private readonly taskStates = new Map<string, TaskState>();

  constructor(
    private readonly backup: BackupService,
    private readonly settings: AdminSettingsService,
    private readonly campaigns: CampaignService,
    private readonly invites: InviteService,
    private readonly orders: OrderService,
    private readonly credit: CreditService,
    private readonly membership: MembershipService,
    private readonly generate: GenerateService,
    private readonly payments: PaymentOrderService,
    private readonly retention: AdminRetentionService,
    private readonly storageCleanup: StorageCleanupService,
  ) {}

  /**
   * 首轮检查。
   *
   * `@Timeout` 在应用 bootstrap 之后才开始计时，此时各模块已完成初始化，
   * 不会再与数据库首次连接竞争。
   */
  @Timeout('admin-scheduler:first-tick', FIRST_TICK_DELAY_MS)
  private async firstTick(): Promise<void> {
    this.logger.log(
      `调度器已启动 (每 ${TICK_MS / 60000} 分钟检查一次;频次/保留份数见系统设置)`,
    );
    await this.tick().catch((e) =>
      this.logger.warn(`首轮调度检查失败: ${(e as Error).message}`),
    );
  }

  /** 周期检查；重入保护在 `tick()` 内，上一轮未结束不会叠加。 */
  @Interval('admin-scheduler:tick', TICK_MS)
  private async scheduledTick(): Promise<void> {
    await this.tick().catch((e) =>
      this.logger.warn(`调度检查失败: ${(e as Error).message}`),
    );
  }

  /**
   * 单轮检查。
   *
   * ⚠ **每个任务独立 try/catch**: 早期版本用一个大 try 包住全部任务,
   * 结果「备份抛错 → 订单超时关闭被跳过」。调度器里一个任务失败
   * 不该连累其它任务 —— 订单不关闭会直接影响用户看到的可用金额。
   */
  async tick(): Promise<void> {
    // 重入保护: 备份是 IO 密集操作, 慢环境下上一轮未结束会被重复触发
    if (this.running) return;
    this.running = true;
    try {
      await this.runTask('order-expire', () => this.maybeCancelExpiredOrders());
      await this.runTask('credit-expire', () => this.maybeExpireCredits());
      await this.runTask('credit-audit', () => this.maybeAuditCredits());
      await this.runTask('backup', () => this.maybeBackup());
      await this.runTask('campaign-expire', () => this.maybeExpireCampaigns());
      await this.runTask('membership', () => this.maybeRunMembership());
      await this.runTask('task-recover', () => this.maybeRecoverInterrupted());
      // 清理放最后：删除可能很慢，不能拖住订单关闭与中断恢复
      await this.runTask('storage-cleanup', () => this.maybeRetryObjectDeletion());
      await this.runTask('cleanup', () => this.maybeCleanup());
    } finally {
      this.running = false;
    }
  }

  /**
   * 执行单个任务并记录结果。
   *
   * 记录四件事: 最近执行时间、耗时、是否成功、连续失败次数。
   * 连续失败要能看到 —— 一个静默失败三周的任务比不设更危险,
   * 因为所有人都会以为它在跑。
   *
   * ⚠ 任务体返回 `false` 表示「本轮没到执行时间」(节流 / 落库判定跳过)：
   * 既不算一次执行，也不能刷新 `lastRunAt`。否则 10 分钟一次的 tick 会把
   * `lastRunAt` 一直推到当前，24 小时级的任务永远等不到下一次。
   */
  private async runTask(name: string, fn: () => Promise<boolean | void>): Promise<void> {
    const rec = this.taskStates.get(name) ?? {
      name,
      lastRunAt: null,
      lastDurationMs: null,
      lastSuccess: null,
      lastError: null,
      consecutiveFailures: 0,
      totalRuns: 0,
    };

    const startedAt = Date.now();
    try {
      if ((await fn()) === false) {
        // 跳过也要登记：后台任务列表要能看到「本轮未到执行时间」的任务
        this.taskStates.set(name, rec);
        return;
      }
      rec.lastRunAt = new Date();
      rec.lastDurationMs = Date.now() - startedAt;
      rec.lastSuccess = true;
      rec.lastError = null;
      rec.consecutiveFailures = 0;
    } catch (e) {
      const message = (e as Error).message;
      rec.lastRunAt = new Date();
      rec.lastDurationMs = Date.now() - startedAt;
      rec.lastSuccess = false;
      rec.lastError = message.slice(0, 300);
      rec.consecutiveFailures += 1;
      // 连续失败要打 ERROR 而非 WARN —— 需要有人真的看到
      this.logger.error(`任务 ${name} 第 ${rec.consecutiveFailures} 次连续失败: ${message}`);
    }
    rec.totalRuns += 1;
    this.taskStates.set(name, rec);
  }

  private async enabled(name: string): Promise<boolean> {
    try {
      return await this.settings.get<boolean>(`scheduler.${name}.enabled`);
    } catch {
      return true;
    }
  }

  private async interval(name: string, fallback: number): Promise<number> {
    try {
      return Number(await this.settings.get<number>(`scheduler.${name}.intervalMinutes`)) * 60_000;
    } catch {
      return fallback;
    }
  }

  /** 各任务最近执行状态, 供后台 B-90 可观测 */
  taskStatus() {
    // 页面必须在首轮调度前也能看到完整任务目录；执行状态仍允许为空。
    return Object.keys(TASK_LABELS).map((name) => {
      const t = this.taskStates.get(name) ?? {
        name,
        lastRunAt: null,
        lastDurationMs: null,
        lastSuccess: null,
        lastError: null,
        consecutiveFailures: 0,
        totalRuns: 0,
      };
      return {
        name: t.name,
        label: TASK_LABELS[t.name] ?? t.name,
        lastRunAt: t.lastRunAt,
        lastDurationMs: t.lastDurationMs,
        lastSuccess: t.lastSuccess,
        lastError: t.lastError,
        consecutiveFailures: t.consecutiveFailures,
        totalRuns: t.totalRuns,
      };
    });
  }

  /**
   * 手动触发指定任务 (运维验证用)。
   *
   * ⚠ **忽略"是否到期"的判定**: 手动触发就是想立刻执行,
   * 让运维能验证"这个任务到底能不能跑通"。
   */
  async runNow(name: string): Promise<{
    name: string;
    status: 'succeeded' | 'failed' | 'skipped';
    reason?: string;
  }> {
    if (this.running) {
      return { name, status: 'skipped', reason: '上一轮调度尚未结束, 请稍后重试' };
    }
    this.running = true;
    try {
      switch (name) {
        case 'order-expire':
          await this.runTask(name, () => this.doCancelExpiredOrders());
          break;
        case 'credit-expire':
          await this.runTask(name, () => this.doExpireCredits());
          break;
        case 'credit-audit':
          await this.runTask(name, () => this.doAuditCredits());
          break;
        case 'membership':
          // runSchedulerTasks 返回统计对象, 但 runTask 只关心「是否执行」,
          // 统计结果已由 MembershipService 落日志, 这里显式丢弃以保持契约一致
          await this.runTask(name, async () => {
            await this.membership.runSchedulerTasks();
          });
          break;
        case 'task-recover':
          await this.runTask(name, () => this.maybeRecoverInterrupted(true));
          break;
        case 'storage-cleanup':
          await this.runTask(name, () => this.maybeRetryObjectDeletion(true));
          break;
        default:
          throw new Error(`不支持的任务: ${name}`);
      }
    } finally {
      this.running = false;
    }
    const state = this.taskStates.get(name);
    return state?.lastSuccess
      ? { name, status: 'succeeded' }
      : { name, status: 'failed', reason: state?.lastError ?? '任务执行失败' };
  }

  // ── B-90 任务一: 订单超时关闭 ─────────────────────────────────────

  /**
   * 关闭超时未支付订单。
   *
   * ⚠ 必须走支付域的 `closeExpired()`：它会先逐个渠道查单，已支付则入账，
   * 查单/关单失败则保留 pending 等下一轮。直接在订单域 `updateMany` 改
   * cancelled 会绕过渠道，把「已付款但回调未到」的订单误关成未支付。
   *
   * 节流: 每 5 分钟最多一次。订单超时是 30 分钟粒度, 5 分钟足够及时。
   */
  private async maybeCancelExpiredOrders(): Promise<boolean> {
    if (!(await this.enabled('order-expire')) || !this.shouldRun('order-expire', await this.interval('order-expire', 5 * 60_000))) return false;
    await this.doCancelExpiredOrders();
    return true;
  }

  private async doCancelExpiredOrders(): Promise<void> {
    const closed = await this.payments.closeExpired(50);
    if (closed > 0) {
      this.logger.log(`订单超时关闭: ${closed} 笔`);
    }
  }

  // ── B-90 任务二: 积分批次过期回收 ─────────────────────────────────

  /**
   * 回收已到期的积分批次。
   *
   * 节流: 每 10 分钟一次。积分过期按天计算, 10 分钟粒度足够,
   * 且回收涉及多次写, 不必过于频繁。
   */
  private async maybeExpireCredits(): Promise<boolean> {
    if (!(await this.enabled('credit-expire')) || !this.shouldRun('credit-expire', await this.interval('credit-expire', 10 * 60_000))) return false;
    await this.doExpireCredits();
    return true;
  }

  private async doExpireCredits(): Promise<void> {
    const res = await this.credit.expireLots();
    if (res.expiredLots > 0) {
      this.logger.log(`积分到期回收: ${res.expiredLots} 批次 / ${res.expiredCredits} 积分`);
    }
  }

  // ── 每日积分账实核对 ─────────────────────────────────────────────

  /** 每日全量核对账户可用余额与批次剩余；发现差额只告警，不自动修数。 */
  private async maybeAuditCredits(): Promise<boolean> {
    if (!(await this.enabled('credit-audit')) || !this.shouldRun('credit-audit', await this.interval('credit-audit', 24 * 60 * 60 * 1000))) return false;
    await this.doAuditCredits();
    return true;
  }

  private async doAuditCredits(): Promise<void> {
    const result = await this.credit.auditConsistency(500);
    if (result.mismatched.length > 0 || result.orphanLotCount > 0) {
      this.logger.error(
        `积分账实核对异常: 扫描 ${result.checked} 个账户, ${result.mismatched.length} 个差额, ` +
          `${result.orphanLotCount} 个孤儿批次 — 需人工核对`,
      );
      return;
    }
    this.logger.log(`积分账实核对通过: ${result.checked} 个账户`);
  }

  // ── 会员调度: 到期处理 + 月度积分发放 ─────────────────────────────

  /**
   * 会员到期与月度积分发放。
   *
   * 节流: 每 30 分钟。积分按月发, 到期按天判 —— 30 分钟粒度足够,
   * 会员数放大后这个频率也不会成为瓶颈。
   */
  private async maybeRunMembership(): Promise<boolean> {
    if (!(await this.enabled('membership')) || !this.shouldRun('membership', await this.interval('membership', 30 * 60_000))) return false;
    await this.membership.runSchedulerTasks();
    return true;
  }

  // ── 存储孤儿文件重试 ───────────────────────────────────────────────

  /**
   * 重试「数据库记录已删、对象没删掉」的存储对象。
   *
   * 请求路径里删除失败只入队（见 `StorageCleanupService`），真正的删除交给这里；
   * 退避时间由队列行自身维护，定时任务只负责把到期行往前推。
   * 节流 10 分钟：孤儿文件不影响用户，晚删几分钟没有代价。
   *
   * @param force 手动触发时跳过节流
   */
  private async maybeRetryObjectDeletion(force = false): Promise<boolean> {
    if (
      !force &&
      (!(await this.enabled('storage-cleanup')) ||
        !this.shouldRun('storage-cleanup', await this.interval('storage-cleanup', 10 * 60_000)))
    ) {
      return false;
    }
    const result = await this.storageCleanup.drain(50);
    if (result.removed > 0) {
      this.logger.log(`存储孤儿文件重试: 删除 ${result.removed} 个`);
    }
    return true;
  }

  // ── 中断补偿: 孤儿任务 + 会员未发放 ───────────────────────────────

  /**
   * 回收心跳已停的孤儿生成任务, 补发「已支付但会员未激活」的订单,
   * 并重试因瞬时故障停在 pending 的注册邀请奖励。
   *
   * 两者同属**中断补偿**: 都是"一次本该完成的动作因为进程/网络中断掉了"。
   * 放在同一个任务里, 是因为它们都需要在故障恢复后尽快跑一轮, 且都必须幂等。
   *
   * 节流 5 分钟: 孤儿判定本身有 10 分钟心跳阈值, 5 分钟粒度足够及时;
   * 会员补发同样几秒内就会重试。
   *
   * @param force 手动触发时跳过节流 —— 运维点「立即执行」就是想马上看到结果
   */
  private async maybeRecoverInterrupted(force = false): Promise<boolean> {
    if (!force && (!(await this.enabled('task-recover')) || !this.shouldRun('task-recover', await this.interval('task-recover', 5 * 60_000)))) return false;
    /*
     * 三项补偿各自独立：队列对账在 Redis 不可达时会抛错，而会员补发与邀请奖励
     * 重试只依赖数据库 —— 串起来写会让一次队列故障连带跳过两项本来能完成的补偿。
     * 逐条兜住后汇总抛出，既保住「失败可见」，也不让一项失败掩盖其它项。
     */
    await this.runSettled([
      ['任务队列对账', () => this.generate.recoverOrphanTasks()],
      ['会员激活补发', () => this.orders.retryPendingMembershipActivation()],
      ['邀请奖励补发', () => this.invites.retryPendingRegisterRewards(100)],
    ]);
    return true;
  }

  /**
   * 依次执行同类补偿动作：单项失败不阻断后续，最后汇总抛出一个错误。
   *
   * 与 `tick()` 里「每个任务独立 try/catch」同一条理由 —— 这里独立的是同一个任务内的
   * 各个动作。汇总抛错是有意的：`runTask` 要把它登记成一次连续失败。
   */
  private async runSettled(
    steps: ReadonlyArray<readonly [string, () => Promise<unknown>]>,
  ): Promise<void> {
    const failures: string[] = [];
    for (const [label, step] of steps) {
      try {
        await step();
      } catch (error) {
        this.logger.warn(`补偿动作失败 (${label}): ${(error as Error).message}`);
        failures.push(`${label}: ${(error as Error).message}`);
      }
    }
    if (failures.length > 0) throw new Error(failures.join('; '));
  }

  /** 节流判定: 距上次执行是否已超过最小间隔 */
  private shouldRun(name: string, minIntervalMs: number): boolean {
    const rec = this.taskStates.get(name);
    if (!rec?.lastRunAt) return true;
    return Date.now() - rec.lastRunAt.getTime() >= minIntervalMs;
  }

  /**
   * 限时活动到期收尾 (M11)。
   *
   * 只改状态, 不还原价格 —— 限时价从不写 Product.priceCents (见 schema 注释),
   * 所以"到期恢复基准价"天然成立。这也是当初不落Product 表的理由:
   * 落表则此处必须补还原逻辑, 且漏一条就是永久错误价。
   */
  private async maybeExpireCampaigns(): Promise<void> {
    await this.campaigns.expireCampaigns();
  }

  /**
   * 到期数据自动清理 (B-100)。
   *
   * 一天最多一轮；「今天是否已跑过」由 `CleanupLog` 的 scheduled 记录判定
   * （见 `AdminRetentionService.runScheduled`），重启不会重复删除。
   * 保留天数取各目标默认值，与后台清理页的默认口径同源。
   */
  private async maybeCleanup(): Promise<boolean> {
    if (!(await this.enabled('cleanup')) || !this.shouldRun('cleanup', await this.interval('cleanup', 24 * 60 * 60 * 1000))) return false;
    const result = await this.retention.runScheduled();
    if (result.skipped) return false;

    for (const item of result.results) {
      if (item.error) {
        this.logger.warn(`保留期清理失败 (${item.table}): ${item.error}`);
      } else if (item.deleted > 0) {
        this.logger.log(`保留期清理 ${item.table}: 删除 ${item.deleted} 条`);
      }
    }

    // 单目标失败已在 runScheduled 内隔离；这里汇总抛出，让后台看到连续失败
    const failed = result.results.filter((item) => item.error);
    if (failed.length > 0) {
      const detail = failed.map((item) => `${item.table}(${item.error})`).join('; ');
      throw new Error(`${failed.length}/${result.results.length} 个清理目标失败: ${detail}`);
    }
    return true;
  }

  /** 到期则执行备份 */
  private async maybeBackup(): Promise<boolean> {
    const frequencyDays = await this.readNumber(SETTING_BACKUP_FREQUENCY, 1);
    if (!ALLOWED_FREQUENCIES.includes(frequencyDays as 1)) {
      this.logger.warn(`备份频次配置非法(${frequencyDays}), 跳过`);
      return false;
    }

    const lastSuccess = await this.lastSuccessAt();
    if (lastSuccess && Date.now() - lastSuccess.getTime() < frequencyDays * 24 * 3600 * 1000) {
      return false;
    }

    this.logger.log(`到达备份周期 (${frequencyDays} 天), 开始执行`);
    await this.backup.run('scheduled');
    return true;
  }

  /** 读数值型设置, 失败回落默认值 */
  private async readNumber(key: string, fallback: number): Promise<number> {
    try {
      const v = await this.settings.get<string | number>(key);
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    } catch {
      // 设置项未在 SETTING_DEFS 登记时 get() 会抛 404, 说明该配置尚未定义
      return fallback;
    }
  }

  private async lastSuccessAt(): Promise<Date | null> {
    const records = await this.backup.list();
    const ok = records
      .filter((r) => r.status === 'succeeded')
      .map((r) => new Date(r.createdAt))
      .sort((a, b) => b.getTime() - a.getTime());
    return ok[0] ?? null;
  }
}
