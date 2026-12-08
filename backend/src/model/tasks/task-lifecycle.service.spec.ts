import { describe, expect, it, vi } from 'vitest';

import { retryBlockOf, TaskLifecycleService } from './task-lifecycle.service';

function setup() {
  const prisma = {
    generationTask: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    routeAttempt: {
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
    },
    billingOrder: { findMany: vi.fn().mockResolvedValue([]) },
    creditLedgerEntry: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { availableDeltaMicrocredits: 0n } }),
    },
  };
  const billing = {
    settle: vi.fn().mockResolvedValue({}),
    refund: vi.fn().mockResolvedValue(true),
    markUncertain: vi.fn().mockResolvedValue(undefined),
  };
  const notifications = { notify: vi.fn().mockResolvedValue(undefined) };
  const service = new TaskLifecycleService(
    prisma as never,
    billing as never,
    { grant: vi.fn() } as never,
    notifications as never,
  );
  return { service, prisma, billing, notifications };
}

const runningTask = {
  id: 'task-1',
  ownerId: 'user-1',
  status: 'running',
  routeRun: 1,
  billingOrderId: 'order-1',
  creditCost: 10,
  parentTaskId: null,
};

describe('retryBlockOf 后台重试判定', () => {
  const failedTask = { status: 'failed', errorCode: 'MODEL_ERROR', modelKey: 'gpt-image-1' };

  it('账单结果不明优先于其它原因，禁止重试', () => {
    expect(retryBlockOf(failedTask, true)?.code).toBe('billing_uncertain');
    expect(retryBlockOf({ ...failedTask, status: 'running' }, true)?.code).toBe(
      'billing_uncertain',
    );
  });

  it('42206 结果不明即使账单已结清也不可重试', () => {
    expect(retryBlockOf({ ...failedTask, errorCode: '42206' }, false)?.code).toBe(
      'result_uncertain',
    );
  });

  it('非失败任务与缺模型快照分别拒绝', () => {
    expect(retryBlockOf({ ...failedTask, status: 'running' }, false)?.code).toBe('not_failed');
    expect(retryBlockOf({ ...failedTask, modelKey: null }, false)?.code).toBe(
      'no_model_snapshot',
    );
  });

  it('普通失败任务可重试', () => {
    expect(retryBlockOf(failedTask, false)).toBeNull();
  });
});

describe('TaskLifecycleService 取消竞态', () => {
  it('先取消任务再回查 attempt；已进入派发态时账单只能转待核对', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    prisma.routeAttempt.findFirst.mockResolvedValue({
      status: 'dispatching',
      dispatchState: 'submission_unknown',
    });

    await expect(service.cancel('task-1', '后台终止')).resolves.toEqual({
      status: 'cancelled',
      billing: 'uncertain',
    });
    expect(prisma.generationTask.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.routeAttempt.findFirst.mock.invocationCallOrder[0],
    );
    expect(billing.markUncertain).toHaveBeenCalledWith(
      'order-1',
      expect.stringContaining('后台终止'),
    );
    expect(billing.refund).not.toHaveBeenCalled();
  });

  it('确认请求从未离开宿主后才退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    prisma.routeAttempt.findFirst.mockResolvedValue({
      status: 'selected',
      dispatchState: 'not_sent',
    });

    await expect(service.cancel('task-1', '后台终止')).resolves.toEqual({
      status: 'cancelled',
      billing: 'refunded',
    });
    expect(billing.refund).toHaveBeenCalledWith('order-1', '后台终止', 'failure');
    expect(billing.markUncertain).not.toHaveBeenCalled();
  });

  it('attempt 已成功但任务尚未收口时终止，仍不得按未派发退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    // markSucceeded 会同步写 accepted；这里刻意制造半写状态，验证取消判定
    // 以 attempt 的成功事实为准，而不是只信任派发字段。
    prisma.routeAttempt.findFirst.mockResolvedValue({
      status: 'succeeded',
      dispatchState: 'not_sent',
    });

    await expect(service.cancel('task-1', '后台终止')).resolves.toEqual({
      status: 'cancelled',
      billing: 'uncertain',
    });
    expect(billing.markUncertain).toHaveBeenCalledWith(
      'order-1',
      expect.stringContaining('后台终止'),
    );
    expect(billing.refund).not.toHaveBeenCalled();
  });
});

describe('TaskLifecycleService 失败退款', () => {
  it('明确未派发的生成失败默认自动退款，不转人工核对', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);

    await expect(
      service.fail('task-1', {
        errorCode: '42204',
        errorMessage: '建连前网络失败且无下一线路',
        reason: 'generation_failed',
      }),
    ).resolves.toBe(true);

    expect(billing.refund).toHaveBeenCalledWith('order-1', '建连前网络失败且无下一线路', 'failure');
    expect(billing.markUncertain).not.toHaveBeenCalled();
  });

  it('通知按 refund + expire 的净可用增量展示，不把过期作废算作退回', async () => {
    const { service, prisma, notifications } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({
      ...runningTask,
      capability: 'image.generate',
    });
    prisma.billingOrder.findMany.mockResolvedValue([{ id: 'billing-order-1' }]);
    prisma.creditLedgerEntry.aggregate.mockResolvedValue({
      _sum: { availableDeltaMicrocredits: 6_000_000n },
    });

    await service.fail('task-1', {
      errorCode: '42204',
      errorMessage: '生成失败',
      reason: 'generation_failed',
    });

    expect(prisma.billingOrder.findMany).toHaveBeenCalledWith({
      where: {
        taskId: { in: ['task-1'] },
        status: 'refunded',
        refundReason: { not: 'route_switch' },
      },
      select: { id: true },
    });
    expect(prisma.creditLedgerEntry.aggregate).toHaveBeenCalledWith({
      where: {
        billingOrderId: { in: ['billing-order-1'] },
        type: { in: ['refund', 'expire'] },
      },
      _sum: { availableDeltaMicrocredits: true },
    });
    expect(notifications.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        vars: expect.objectContaining({ credits: 6 }),
        fallbackBody: expect.stringContaining('6 积分已退回'),
      }),
    );
  });

  it('非首张模块独立失败也要通知，不因 parentTaskId 静默退款', async () => {
    const { service, prisma, notifications } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({
      ...runningTask,
      parentTaskId: 'parent-1',
    });
    prisma.billingOrder.findMany.mockResolvedValue([{ id: 'billing-order-child' }]);
    prisma.creditLedgerEntry.aggregate.mockResolvedValue({
      _sum: { availableDeltaMicrocredits: 10_000_000n },
    });

    await service.fail('task-1', {
      errorCode: '42201',
      errorMessage: '模块生成失败',
      reason: 'generation_failed',
    });

    expect(notifications.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        vars: expect.objectContaining({ credits: 10 }),
      }),
    );
  });

  it('一张失败不再连坐取消同批其它模块', async () => {
    const { service, prisma } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);

    await service.fail('task-1', {
      errorCode: '42201',
      errorMessage: '生成失败',
      reason: 'generation_failed',
    });

    // 只有后台显式终止（cancel）才读取并取消子任务
    expect(prisma.generationTask.findMany).not.toHaveBeenCalled();
  });

  it('退款失败时取消结果不能谎报已退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    prisma.routeAttempt.findFirst.mockResolvedValue({
      status: 'selected',
      dispatchState: 'not_sent',
    });
    billing.refund.mockRejectedValue(new Error('钱包结算失败'));

    await expect(service.cancel('task-1', '后台终止')).resolves.toEqual({
      status: 'cancelled',
      billing: 'uncertain',
    });
  });

  it('净可用增量为 0 时明确说明过期作废，不宣称原额退回', async () => {
    const { service, prisma, notifications } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    prisma.billingOrder.findMany.mockResolvedValue([{ id: 'billing-order-1' }]);
    prisma.creditLedgerEntry.aggregate.mockResolvedValue({
      _sum: { availableDeltaMicrocredits: 0n },
    });

    await service.fail('task-1', {
      errorCode: '42204',
      errorMessage: '生成失败',
      reason: 'generation_failed',
    });

    expect(notifications.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        vars: expect.objectContaining({ credits: 0 }),
        fallbackTitle: '生成失败，积分未增加',
        fallbackBody: expect.stringContaining('过期部分已作废'),
      }),
    );
    expect(notifications.notify).toHaveBeenCalledWith(
      expect.not.objectContaining({ fallbackBody: expect.stringContaining('原额退回') }),
    );
  });
});

describe('TaskLifecycleService 成功结算', () => {
  it('多图融合结算传入实际交付张数', async () => {
    const { service, billing } = setup();

    await expect(
      service.succeed(
        { id: 'task-1', ownerId: 'user-1', billingOrderId: 'order-1', providerRequestId: null },
        { outputAssetIds: ['asset-1'], aigcMeta: '{}' },
      ),
    ).resolves.toBe(true);

    expect(billing.settle).toHaveBeenCalledWith(
      'order-1',
      expect.objectContaining({ deliveredQuantity: 1 }),
    );
  });
});

describe('TaskLifecycleService 取消后的派发结果收敛', () => {
  it('取消时仍可能派发，随后确认请求未到达上游时自动退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({
      ...runningTask,
      status: 'cancelled',
      parentTaskId: 'parent-1',
    });
    prisma.routeAttempt.findMany.mockResolvedValue([
      { status: 'failed', dispatchState: 'rejected_no_job' },
    ]);

    await expect(service.reconcileCancelledTask('task-1', 'generation_failed')).resolves.toBe(true);

    expect(billing.refund).toHaveBeenCalledWith(
      'order-1',
      '已确认请求未到达上游，取消任务自动退款',
      'failure',
    );
    expect(billing.markUncertain).not.toHaveBeenCalled();
  });

  it('仍有结果不明的派发尝试时不得自动退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({
      ...runningTask,
      status: 'cancelled',
      parentTaskId: 'parent-1',
    });
    prisma.routeAttempt.findMany.mockResolvedValue([
      { status: 'failed', dispatchState: 'rejected_no_job' },
      { status: 'dispatching', dispatchState: 'submission_unknown' },
    ]);

    await expect(service.reconcileCancelledTask('task-1', 'generation_failed')).resolves.toBe(
      false,
    );

    expect(billing.refund).not.toHaveBeenCalled();
    expect(billing.markUncertain).not.toHaveBeenCalled();
  });
});

describe('TaskLifecycleService 租约围栏', () => {
  it('成功收口必须校验当前执行租约，租约已变时拒绝结算', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.succeed(
        { id: 'task-1', ownerId: 'user-1', billingOrderId: 'order-1', providerRequestId: null },
        { outputAssetIds: ['asset-1'], aigcMeta: '{}' },
        { leaseOwner: 'worker-1' },
      ),
    ).resolves.toBe(false);
    expect(prisma.generationTask.updateMany).toHaveBeenCalledWith({
      where: { id: 'task-1', status: 'running', leaseOwner: 'worker-1' },
      data: expect.objectContaining({ status: 'succeeded' }),
    });
    expect(billing.settle).not.toHaveBeenCalled();
  });

  it('恢复结果不明时按旧 owner 与旧 leaseUntil 精确 CAS', async () => {
    const { service, prisma, billing } = setup();
    const leaseUntil = new Date(1);
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);

    await expect(
      service.uncertain('task-1', '租约过期', { leaseOwner: 'worker-old', leaseUntil }),
    ).resolves.toBe(true);
    expect(prisma.generationTask.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'task-1',
        status: { in: ['queued', 'running'] },
        leaseOwner: 'worker-old',
        leaseUntil,
      },
      data: expect.objectContaining({ status: 'failed', stage: 'uncertain' }),
    });
    expect(billing.markUncertain).toHaveBeenCalledWith('order-1', '租约过期');
  });

  it('失败收口必须校验当前 owner，租约已变时不得退款', async () => {
    const { service, prisma, billing } = setup();
    prisma.generationTask.findUnique.mockResolvedValue(runningTask);
    prisma.generationTask.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.fail(
        'task-1',
        { errorCode: '42201', errorMessage: '生成失败', reason: 'generation_failed' },
        { leaseOwner: 'worker-old' },
      ),
    ).resolves.toBe(false);

    expect(prisma.generationTask.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'task-1',
        status: { in: ['queued', 'running'] },
        leaseOwner: 'worker-old',
      },
      data: expect.objectContaining({ status: 'failed' }),
    });
    expect(billing.refund).not.toHaveBeenCalled();
  });
});
