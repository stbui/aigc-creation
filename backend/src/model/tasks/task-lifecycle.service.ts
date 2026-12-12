/**
 * 任务终态与计费收口。
 *
 * 移植自 open-ai-canvas `internal/app/task_execution.go` 的 `finishTask` /
 * `failTask` / `cancelTask`。所有「任务结束」的动作都收在这里，是因为
 * **任务状态与账单状态必须同时落定**：只改任务不改账单会漏退款，
 * 只改账单不改任务会让用户看到「生成中」却已经扣费。
 *
 * 三条不可违背的规则：
 *   1. **CAS 认领**：只有真正把任务从 queued/running 改写为终态的那次调用
 *      才动账单，重复执行安全（worker 崩溃后恢复、后台终止与执行路径会并发）；
 *   2. **失败按账单退款，不按任务快照**：账单里是用户实际被预留的金额，
 *      任务上的 `creditCost` 只是展示快照；
 *   3. **上游可能已产出时不退款**：转 `uncertain` 等人工核对，
 *      自动退款等于平台白付一次模型调用费。
 */

import { Injectable, Logger } from '@nestjs/common';
import { getCapability } from '../../capabilities/capability.registry';
import { AppError } from '../../common/app.exception';
import { CreditService, microcreditsToCredits } from '../../credits/credit.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BillingService } from '../billing/billing.service';

/** 任务终态错误码（与前端展示口径一致） */
export const TASK_ERROR = {
  /** 生成失败（有线路但全部失败 / 执行异常） */
  generationFailed: '42201',
  /** 执行中断（进程崩溃，已回收） */
  interrupted: '42202',
  /** AIGC 标识失败（fail-closed） */
  labelFailed: '42203',
  /** 没有可用线路 */
  noRoute: '42204',
  /** 遮罩重绘没有支持编辑端点的线路 */
  maskUnsupported: '42205',
  /** 结果不明，待人工核对（不退款） */
  uncertain: '42206',
} as const;

export type TaskErrorCode = (typeof TASK_ERROR)[keyof typeof TASK_ERROR];

/**
 * 任务「进行中」状态集合：queued（已预留、等 worker 领取）与 running（worker 已领取）。
 * 取值与 schema.prisma 的 GenerationTask.status 一致（String 存储）。
 * Prisma 的 `in` 过滤要求可变 `string[]`，故不加 `as const`。
 */
export const TASK_ACTIVE_STATUSES: string[] = ['queued', 'running'];

export type RetryBlockCode =
  | 'billing_uncertain'
  | 'result_uncertain'
  | 'no_model_snapshot'
  | 'not_failed';

export interface RetryBlock {
  code: RetryBlockCode;
  reason: string;
}

/**
 * 后台重试的统一判定 —— 列表、详情与重试接口共用这一份口径。
 *
 * 顺序即优先级：
 *   1. 账单结果不明时任何重试都可能二次计费，必须先人工核对；
 *   2. 任务本身为 42206 时，即使账单已结清也不能重新执行，
 *      上游可能已经产出，正确出口是让用户重新发起生成；
 *   3. 存量任务缺模型快照无法解析线路，明确拒绝而不是排队后立刻失败。
 */
export function retryBlockOf(
  task: { status: string; errorCode: string | null; modelKey: string | null },
  billingUncertain: boolean,
): RetryBlock | null {
  if (billingUncertain) {
    return {
      code: 'billing_uncertain',
      reason: '任务账单结果不明，请先在「生成账单」中核对并结算或退款；确认后由用户重新发起生成',
    };
  }
  if (task.status !== 'failed') {
    return { code: 'not_failed', reason: '仅失败任务可重试' };
  }
  if (task.errorCode === TASK_ERROR.uncertain) {
    return {
      code: 'result_uncertain',
      reason: '结果不明的任务不能重试，请核对账单后由用户重新发起生成',
    };
  }
  if (!task.modelKey) {
    return { code: 'no_model_snapshot', reason: '存量任务没有模型快照，无法重试' };
  }
  return null;
}

export type FailureReason = 'generation_failed' | 'cancelled_by_admin' | 'recovered';

@Injectable()
export class TaskLifecycleService {
  private readonly log = new Logger(TaskLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly billing: BillingService,
    /** 存量任务（无账单）的退款仍走旧积分服务 */
    private readonly credit: CreditService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * 任务成功：结算账单并把任务置为 succeeded。
   *
   * 结算失败**不回滚产出**：用户已经拿到图，账单转 `uncertain` 由人工核对；
   * 把已交付的结果收回只会让用户既没图也没积分。
   */
  async succeed(
    task: {
      id: string;
      ownerId: string;
      billingOrderId: string | null;
      providerRequestId: string | null;
    },
    input: {
      outputAssetIds: string[];
      aigcMeta: string;
      providerRequestId?: string;
      outputDurationMs?: number;
    },
    /** 传入后只有仍持有该租约的执行者才能提交结果，防止过期执行者覆盖接管者。 */
    guard?: { leaseOwner: string },
  ): Promise<boolean> {
    const claimed = await this.prisma.generationTask.updateMany({
      where: {
        id: task.id,
        status: 'running',
        ...(guard ? { leaseOwner: guard.leaseOwner } : {}),
      },
      data: {
        status: 'succeeded',
        outputAssetId: input.outputAssetIds[0] ?? null,
        outputAssetIds: JSON.stringify(input.outputAssetIds),
        aigcMeta: input.aigcMeta,
        stage: 'done',
        progress: 100,
        leaseOwner: '',
        leaseUntil: null,
        nextPollAt: null,
        pollStage: '',
        mediaRecoveryError: null,
        pendingResult: null,
        ...(input.providerRequestId ? { providerRequestId: input.providerRequestId } : {}),
      },
    });
    if (claimed.count === 0) {
      // 已被后台终止 / 恢复流程改写：产出已登记，但任务不属于本次调用
      this.log.warn(`任务 ${task.id} 在落结果前已离开 running 或租约已变更，跳过结算`);
      return false;
    }
    if (!task.billingOrderId) return true;
    try {
      await this.billing.settle(task.billingOrderId, {
        providerRequestId: input.providerRequestId ?? task.providerRequestId ?? undefined,
        audioDurationMs: input.outputDurationMs,
        deliveredQuantity: input.outputAssetIds.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.log.error(`任务 ${task.id} 已交付但结算失败，转人工核对：${message}`);
      await this.billing
        .markUncertain(task.billingOrderId, `结算失败：${message}`)
        .catch(() => undefined);
    }
    return true;
  }

  /** 任务失败：退款（默认）或转人工核对 */
  async fail(
    taskId: string,
    input: {
      errorCode: TaskErrorCode | string;
      errorMessage?: string;
      reason: FailureReason;
      refund?: boolean;
    },
    guard?: { leaseOwner: string; leaseUntil?: Date | null },
  ): Promise<boolean> {
    const task = await this.prisma.generationTask.findUnique({ where: { id: taskId } });
    if (!task) return false;
    const claimed = await this.prisma.generationTask.updateMany({
      where: {
        id: taskId,
        status: { in: TASK_ACTIVE_STATUSES },
        ...(guard ? { leaseOwner: guard.leaseOwner } : {}),
        ...(guard?.leaseUntil !== undefined ? { leaseUntil: guard.leaseUntil } : {}),
      },
      data: {
        status: 'failed',
        errorCode: String(input.errorCode),
        stage: 'failed',
        leaseOwner: '',
        leaseUntil: null,
        nextPollAt: null,
        pendingResult: null,
        ...(input.errorMessage ? { mediaRecoveryError: input.errorMessage.slice(0, 1000) } : {}),
      },
    });
    if (claimed.count === 0) return false;

    /*
     * 模块之间互不连坐：一张失败只退自己的账单，其余模块继续执行。
     * 只有后台显式终止 / 整批取消（`cancel()`）才连带处理兄弟任务 ——
     * 否则「第一张失败」会让用户本可拿到的其余模块白白被取消。
     */
    if (input.refund === false) {
      await this.toUncertain(taskId, task.billingOrderId, input.errorMessage ?? input.reason);
      return true;
    }
    await this.refund(task, input.reason, input.errorMessage ?? '', true);
    return true;
  }

  /**
   * 结果不明：任务判失败但**不退款**，账单转 uncertain 等人工核对。
   *
   * 只用于「请求可能已经打到上游」的失败（超时 / 5xx / 建连后中断 / 轮询失败）。
   * 自动退款会让平台为一次已完成的上游调用白付钱，也可能让用户拿回积分
   * 同时又拿到图。
   */
  async uncertain(
    taskId: string,
    message: string,
    guard?: { leaseOwner: string; leaseUntil?: Date | null },
  ): Promise<boolean> {
    const task = await this.prisma.generationTask.findUnique({ where: { id: taskId } });
    if (!task) return false;
    const claimed = await this.prisma.generationTask.updateMany({
      where: {
        id: taskId,
        status: { in: TASK_ACTIVE_STATUSES },
        ...(guard ? { leaseOwner: guard.leaseOwner } : {}),
        ...(guard?.leaseUntil !== undefined ? { leaseUntil: guard.leaseUntil } : {}),
      },
      data: {
        status: 'failed',
        errorCode: TASK_ERROR.uncertain,
        stage: 'uncertain',
        mediaRecoveryError: message.slice(0, 1000),
        leaseOwner: '',
        leaseUntil: null,
        nextPollAt: null,
        pendingResult: null,
      },
    });
    if (claimed.count === 0) return false;
    await this.toUncertain(taskId, task.billingOrderId, message);
    return true;
  }

  /**
   * 后台终止。
   *
   * 已派发的任务不能自动退款：上游可能正在生成并计费。此时任务置 `cancelled`，
   * 账单转 `uncertain`，由运营按上游调用记录决定退款还是结算。
   */
  async cancel(taskId: string, reason: string): Promise<{ status: string; billing: string }> {
    const task = await this.prisma.generationTask.findUnique({ where: { id: taskId } });
    if (!task) throw new AppError(40400, '任务不存在', 404);
    if (!TASK_ACTIVE_STATUSES.includes(task.status as (typeof TASK_ACTIVE_STATUSES)[number])) {
      throw new AppError(40000, '仅等待中或执行中的任务可终止', 400);
    }

    const claimed = await this.prisma.generationTask.updateMany({
      where: { id: taskId, status: { in: TASK_ACTIVE_STATUSES } },
      data: {
        status: 'cancelled',
        stage: 'cancelled',
        leaseOwner: '',
        leaseUntil: null,
        nextPollAt: null,
        pendingResult: null,
      },
    });
    if (claimed.count === 0) throw new AppError(40009, '任务状态已变更，请刷新后重试', 409);

    const refundedChildren = await this.cancelQueuedChildren(taskId, 'cancelled_by_admin');

    /*
     * 必须先落任务终态，再判断请求是否已离开宿主。反过来会留下竞态窗口：
     * worker 在检查与取消 CAS 之间把 attempt 改成 submission_unknown，随后仍
     * 调上游，而本方法却按「未派发」退款。先取消后回查时，worker 的租约闸门
     * 会看到 cancelled 停止发送；若 attempt 已进入派发态，则账单必须转待核对。
     */
    const dispatched = await this.wasDispatched(taskId, task.routeRun);
    if (dispatched) {
      await this.toUncertain(taskId, task.billingOrderId, `后台终止：${reason}`);
      return { status: 'cancelled', billing: 'uncertain' };
    }
    const refunded = await this.refund(task, 'cancelled_by_admin', reason, true, refundedChildren);
    return {
      status: 'cancelled',
      billing: task.billingOrderId ? (refunded ? 'refunded' : 'uncertain') : 'none',
    };
  }

  /**
   * 取消时 attempt 仍可能处于 `submission_unknown`，worker 随后才拿到明确结果。
   *
   * 取消路径为了不误退「可能已到上游」的请求会先转 `uncertain`；如果之后上游
   * 明确拒绝、连接在建连前失败（`rejected_no_job`），就必须把冻结积分自动退回。
   * 这里每次重新读取全部 attempt，只有确认本轮没有任何结果不明的派发时才退款。
   */
  async reconcileCancelledTask(taskId: string, reason: FailureReason): Promise<boolean> {
    const task = await this.prisma.generationTask.findUnique({ where: { id: taskId } });
    if (!task || task.status !== 'cancelled') return false;

    const attempts = await this.prisma.routeAttempt.findMany({
      where: { taskId, routeRun: task.routeRun },
      select: { status: true, dispatchState: true },
    });
    const mayHaveDispatched = attempts.some(
      (attempt) =>
        attempt.status === 'succeeded' ||
        attempt.dispatchState === 'accepted' ||
        attempt.dispatchState === 'submission_unknown',
    );
    if (mayHaveDispatched) return false;

    return this.refund(task, reason, '已确认请求未到达上游，取消任务自动退款', false);
  }

  // ── 内部 ──────────────────────────────────────────────────────────

  /**
   * 后台整批终止时取消尚未结束的子任务，并退回它们自己的账单。
   *
   * 每张图各有一份预授权，取消就要按各自账单退回，否则这批钱会一直冻结在
   * 钱包里。已经越过派发 CAS 的子任务不能按未派发退款：这里先取消任务，
   * 再按 attempt 事实将账单转 `uncertain`，等待人工核对上游是否已计费。
   *
   * @returns 本次真正退款成功的子任务 id，供父任务汇总一条通知
   */
  private async cancelQueuedChildren(
    parentTaskId: string,
    reason: FailureReason,
  ): Promise<string[]> {
    const children = await this.prisma.generationTask.findMany({
      where: { parentTaskId, status: { in: TASK_ACTIVE_STATUSES } },
    });
    const refunded: string[] = [];
    for (const child of children) {
      const claimed = await this.prisma.generationTask
        .updateMany({
          where: { id: child.id, status: { in: TASK_ACTIVE_STATUSES } },
          data: {
            status: 'cancelled',
            stage: 'cancelled',
            leaseOwner: '',
            leaseUntil: null,
            nextPollAt: null,
            pendingResult: null,
          },
        })
        .catch(() => undefined);
      // 通知由父任务按整批汇总发一条，这里只退钱
      if (!claimed?.count) continue;
      // 同样先取消再回查：如果 worker 已越过派发 CAS，账单只能转待核对。
      if (await this.wasDispatched(child.id, child.routeRun)) {
        await this.toUncertain(child.id, child.billingOrderId, `同批次的其它图已取消：${reason}`);
      } else if (await this.refund(child, reason, '同批次的其它图已取消', false)) {
        refunded.push(child.id);
      }
    }
    return refunded;
  }

  /** 是否已有请求离开过宿主（决定能否自动退款） */
  private async wasDispatched(taskId: string, routeRun: number): Promise<boolean> {
    const attempt = await this.prisma.routeAttempt.findFirst({
      where: { taskId, routeRun },
      orderBy: { attemptNumber: 'desc' },
    });
    if (!attempt) return false;
    return (
      attempt.status === 'succeeded' ||
      attempt.dispatchState === 'accepted' ||
      attempt.dispatchState === 'submission_unknown'
    );
  }

  /** 退款：新任务按账单，存量任务（无账单）回退旧积分批次。返回是否真的退成功 */
  private async refund(
    task: {
      id: string;
      ownerId: string;
      billingOrderId: string | null;
      creditCost: number;
      parentTaskId?: string | null;
    },
    reason: FailureReason,
    message: string,
    /** 是否发站内信：同批次被后台整批终止的其它图沉默退钱，由父任务汇总发一条 */
    notify = true,
    /** 本次取消连带退款的子任务；用于汇总通知金额，避免把历史退款也算进来 */
    extraRefundedTaskIds: string[] = [],
  ): Promise<boolean> {
    /*
     * 零价且无账单的任务（管理员重试）根本没扣过钱：既不退款，也不能发
     * 「积分已退回 0」—— 一条假退款通知比不通知更让人困惑。
     */
    if (!task.billingOrderId && task.creditCost === 0) return true;
    const labels: Record<FailureReason, string> = {
      generation_failed: '生成失败自动退还',
      cancelled_by_admin: '任务被终止自动退还',
      recovered: '任务中断自动退还',
    };
    try {
      if (task.billingOrderId) {
        await this.billing.refund(task.billingOrderId, message || labels[reason], 'failure');
      } else if (task.creditCost > 0) {
        // P4-b 之前的存量任务：积分由旧 CreditService 扣，没有账单行
        await this.credit.grant({
          userId: task.ownerId,
          credits: task.creditCost,
          source: 'grant',
          taskId: task.id,
          idempotencyKey: `refund:task:${task.id}`,
          reason: labels[reason],
          // 补偿退款: 展示为「退款相关」而不是「发放」。type 仍是 grant（无账单行），
          // 绑定关系在 `resolveBusinessType` 的 refund 项里已放行。
          businessType: 'refund',
        });
      }
    } catch (error) {
      // 退款失败是资损，必须显式告警而非静默
      this.log.error(
        `★资损: 退款失败 task=${task.id} user=${task.ownerId}: ${(error as Error).message}`,
      );
      return false;
    }
    if (notify)
      await this.notifyFailure(task.ownerId, task.id, labels[reason], task, extraRefundedTaskIds);
    return true;
  }

  /**
   * 本次实际退回的积分。
   *
   * 一次提交拆成 N 张时每张各有账单；后台整批终止会逐张退款，但只由父任务
   * 发一条汇总通知。汇总范围必须**严格是本次退款的账单** —— 把同批此前已
   * 独立失败退过的历史账单也算进来，用户会看到与本次失败无关的金额。
   */
  private async refundedCreditsOf(
    task: {
      id: string;
      billingOrderId: string | null;
      parentTaskId?: string | null;
    },
    extraRefundedTaskIds: string[] = [],
  ): Promise<number> {
    const taskIds = [task.id, ...extraRefundedTaskIds];
    const orders = await this.prisma.billingOrder.findMany({
      where: {
        taskId: { in: taskIds },
        status: 'refunded',
        refundReason: { not: 'route_switch' },
      },
      select: { id: true },
    });
    /*
     * 换线的旧账单退款不是「用户拿回钱」：那是预授权从旧线路挪到新线路，
     * 算进通知金额会让用户看到「已退 N 分」但余额没变。
     *
     * 钱包退款会先记一条 refund（预留全额回填），命中过期批次时再记一条
     * expire（立即作废）。通知必须取两条流水的净可用增量，而不是账单上的
     * refundedAmount —— 后者会把已作废部分也算成用户拿到的积分。
     */
    const refundedOrderIds = orders.map((order) => order.id);
    if (refundedOrderIds.length === 0) return 0;
    const ledger = await this.prisma.creditLedgerEntry.aggregate({
      where: {
        billingOrderId: { in: refundedOrderIds },
        type: { in: ['refund', 'expire'] },
      },
      _sum: { availableDeltaMicrocredits: true },
    });
    return microcreditsToCredits(ledger._sum.availableDeltaMicrocredits ?? 0n);
  }

  private async toUncertain(
    taskId: string,
    billingOrderId: string | null,
    message: string,
  ): Promise<void> {
    if (!billingOrderId) return;
    await this.billing
      .markUncertain(billingOrderId, message.slice(0, 1000))
      .catch((error: Error) => {
        this.log.error(`账单转待核对失败 task=${taskId}: ${error.message}`);
      });
  }

  /** 只有**真的退成功**才通知：退款失败时发「积分已退回」会变成假证据 */
  private async notifyFailure(
    ownerId: string,
    taskId: string,
    reason: string,
    task: { id: string; billingOrderId: string | null; parentTaskId?: string | null },
    extraRefundedTaskIds: string[] = [],
  ): Promise<void> {
    try {
      const row = await this.prisma.generationTask
        .findUnique({ where: { id: taskId }, select: { capability: true } })
        .catch(() => null);
      const capabilityName = row?.capability
        ? (getCapability(row.capability)?.name ?? row.capability)
        : '生成任务';
      const credits = await this.refundedCreditsOf(task, extraRefundedTaskIds).catch(() => 0);
      const refunded = credits > 0;
      await this.notifications.notify({
        userId: ownerId,
        type: 'task_failed',
        vars: { capability: capabilityName, credits, reason },
        fallbackTitle: refunded ? '生成失败，积分已退回' : '生成失败，积分未增加',
        fallbackBody: refunded
          ? `生成「${capabilityName}」失败，${credits} 积分已退回。`
          : `生成「${capabilityName}」失败，未增加可用积分，过期部分已作废。`,
        link: '/works',
        emailEvent: 'task_failed',
      });
    } catch (error) {
      this.log.warn(`任务失败通知发送失败 task=${taskId}: ${(error as Error).message}`);
    }
  }
}
