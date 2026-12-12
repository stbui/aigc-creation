import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../common/app.exception';
import { PaymentNotificationExceptionService } from './payment-notification-exception.service';

const ORDER_NO = 'HJ202612120001';

function makePrisma() {
  const run = { id: 'run_1' };
  return {
    paymentReconciliationRun: {
      findFirst: vi.fn().mockResolvedValue(null),
      aggregate: vi.fn().mockResolvedValue({ _max: { attempt: 2 } }),
      create: vi.fn().mockResolvedValue(run),
      update: vi.fn().mockResolvedValue({}),
    },
    paymentReconciliationItem: {
      upsert: vi.fn().mockResolvedValue({}),
      groupBy: vi.fn().mockResolvedValue([
        { result: 'matched', _count: { _all: 2 } },
        { result: 'credit_failed', _count: { _all: 1 } },
      ]),
    },
    order: {
      findUnique: vi.fn().mockResolvedValue({ status: 'paid' }),
    },
  };
}

function makeHarness() {
  const prisma = makePrisma();
  const exceptions = {
    recordManual: vi.fn().mockResolvedValue({}),
    autoRefundCancelledPayment: vi.fn().mockResolvedValue({ outcome: 'refunded' }),
  };
  const service = new PaymentNotificationExceptionService(
    prisma as never,
    exceptions as never,
  );
  return { service, prisma, exceptions };
}

function input(overrides: Partial<Parameters<PaymentNotificationExceptionService['recordException']>[0]> = {}) {
  return {
    providerId: 'alipay',
    providerInstanceId: 'default',
    merchantOrderNo: ORDER_NO,
    providerTradeNo: 'trade_1',
    amountCents: 1005,
    currency: 'CNY',
    result: 'credit_failed',
    detail: 'x'.repeat(500),
    ...overrides,
  };
}

describe('PaymentNotificationExceptionService', () => {
  it('新建当日通知来源的对账运行，并幂等写入截断后的差异明细', async () => {
    const { service, prisma } = makeHarness();

    await service.recordException(input());

    expect(prisma.paymentReconciliationRun.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        providerId: 'alipay',
        providerInstanceId: 'default',
        attempt: 3,
        source: 'notification',
        status: 'completed',
      }),
    });
    expect(prisma.paymentReconciliationItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          runId_merchantOrderNo_providerTradeNo: {
            runId: 'run_1',
            merchantOrderNo: ORDER_NO,
            providerTradeNo: 'trade_1',
          },
        },
        create: expect.objectContaining({ detail: 'x'.repeat(200) }),
        update: { result: 'credit_failed', detail: 'x'.repeat(200) },
      }),
    );
    expect(prisma.paymentReconciliationRun.update).toHaveBeenCalledWith({
      where: { id: 'run_1' },
      data: {
        totalItems: 3,
        matchItems: 2,
        recoveredItems: 0,
        errorItems: 1,
      },
    });
  });

  it('部分实例缺省时回落到 default 实例', async () => {
    const { service, prisma } = makeHarness();

    await service.recordException(input({ providerInstanceId: undefined }));

    expect(prisma.paymentReconciliationRun.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ providerInstanceId: 'default' }),
      }),
    );
  });

  it('已取消订单的差异走自动原路退款，而不是转人工', async () => {
    const { service, prisma, exceptions } = makeHarness();
    prisma.order.findUnique.mockResolvedValue({ status: 'cancelled' });

    await service.recordException(input({ orderId: 'order_1' }));

    expect(prisma.order.findUnique).toHaveBeenCalledWith({
      where: { id: 'order_1' },
      select: { status: true },
    });
    expect(exceptions.autoRefundCancelledPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        merchantOrderNo: ORDER_NO,
        providerTradeNo: 'trade_1',
        amountCents: 1005,
      }),
    );
    expect(exceptions.recordManual).not.toHaveBeenCalled();
  });

  it('落库失败必须向上游抛出，不能吞掉真实扣款', async () => {
    const { service, prisma } = makeHarness();
    prisma.paymentReconciliationItem.upsert.mockRejectedValue(
      new AppError(50001, 'db down', 500),
    );

    await expect(service.recordException(input())).rejects.toThrow(
      'db down',
    );
  });
});
