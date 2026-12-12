import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../common/app.exception';
import { PaymentNotificationLocator } from './payment-notification-locator';
import type { NotificationResult } from './adapters/types';
import type { ResolvedPaymentConfig } from './payment-config.types';

const OLD_CONFIG_ID = 'cfg_old';
const NEW_CONFIG_ID = 'cfg_new';
const ORDER_NO = 'HJ202612120002';

function config(id: string, version: number): ResolvedPaymentConfig {
  return {
    id,
    providerId: 'epay',
    instanceId: 'instance_shared',
    name: id,
    sortOrder: 0,
    version,
    enabled: true,
    closeAfterMinutes: 30,
    minAmountCents: null,
    maxAmountCents: null,
    dailyLimitCents: null,
    refundEnabled: true,
    paymentMethods: ['alipay', 'wechat'],
    values: { mchId: `${id}-mch`, key: `${id}-key` },
  };
}

const OLD = config(OLD_CONFIG_ID, 1);
const NEW = config(NEW_CONFIG_ID, 2);

function ok(providerTradeNo = 'ali_trade_1'): NotificationResult {
  return {
    ok: true,
    eventId: 'evt_1',
    merchantOrderNo: ORDER_NO,
    providerTradeNo,
    amountCents: 1005,
    currency: 'CNY',
    state: 'paid',
    providerStatus: 'TRADE_SUCCESS',
    ackSuccess: true,
    rawPayload: '{}',
  };
}

function makeHarness(payments: Array<Record<string, unknown>>) {
  const references = payments.map((payment, index) => ({
    id: `pay_${index}`,
    providerConfigId: OLD_CONFIG_ID,
    providerInstanceId: 'instance_shared',
    providerMethod: 'alipay',
    providerRef: 'epay-trade-1',
    payTransactionId: null,
    status: 'pending',
    createdAt: new Date(Date.now() - index * 1000),
    ...payment,
  }));
  const prisma = {
    order: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'order_1',
        providerInstanceId: 'instance_shared',
      }),
    },
    payment: {
      findMany: vi.fn().mockResolvedValue(references),
    },
  };
  const byId = new Map([
    [OLD.id, OLD],
    [NEW.id, NEW],
  ]);
  const configs = {
    byId: vi.fn(async (id: string) => byId.get(id)),
    byIds: vi.fn(async (ids: string[]) => {
      const out = new Map<string, ResolvedPaymentConfig>();
      for (const id of ids) {
        const found = byId.get(id);
        if (found) out.set(id, found);
      }
      return out;
    }),
    resolveForOrder: vi.fn().mockResolvedValue(NEW),
  };
  const locator = new PaymentNotificationLocator(
    prisma as never,
    configs as never,
  );
  return { locator, prisma, configs };
}

function adapter() {
  return {
    verifyNotification: vi.fn(async (_args: { expectedPaymentMethod?: string }) => ok()),
    ack: vi.fn(),
  };
}

const input = {
  providerId: 'epay' as const,
  headers: {},
  rawBody: Buffer.from('{}'),
  body: { param: ORDER_NO, orderId: 'epay-trade-1', type: 'alipay' },
};

describe('PaymentNotificationLocator', () => {
  it('明文回调缺少商户订单号时在验签前拒绝', async () => {
    const { locator } = makeHarness([]);

    await expect(
      locator.resolvePlainCanonical(
        { ...input, body: { orderId: 'epay-trade-1' } },
        adapter() as never,
      ),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('历史支付没有 providerConfigId 时按自身实例解析配置，而不是跨实例试配', async () => {
    const { locator, configs } = makeHarness([
      { providerConfigId: null, providerInstanceId: 'instance_legacy' },
    ]);

    const resolved = await locator.resolvePlainCanonical(input, adapter() as never);

    expect(configs.resolveForOrder).toHaveBeenCalledWith({
      channel: 'epay',
      providerConfigId: null,
      providerInstanceId: 'instance_legacy',
    });
    expect(resolved.config.id).toBe(NEW_CONFIG_ID);
    expect(resolved.payment?.id).toBe('pay_0');
  });

  it('多个历史配置同时验签通过、交易号无法消歧时拒绝', async () => {
    const { locator } = makeHarness([
      { providerConfigId: OLD_CONFIG_ID, payTransactionId: 'other' },
      { providerConfigId: NEW_CONFIG_ID, payTransactionId: 'other_2' },
    ]);

    await expect(
      locator.resolvePlainCanonical(input, adapter() as never),
    ).rejects.toThrow('匹配到多个历史支付配置');
  });

  it('多个配置验签通过但交易号唯一命中已落库支付时直接锁定', async () => {
    const { locator } = makeHarness([
      { providerConfigId: OLD_CONFIG_ID, payTransactionId: 'other' },
      { providerConfigId: NEW_CONFIG_ID, payTransactionId: 'ali_trade_1' },
    ]);

    const resolved = await locator.resolvePlainCanonical(input, adapter() as never);

    expect(resolved.config.id).toBe(NEW_CONFIG_ID);
    expect(resolved.payment?.id).toBe('pay_1');
  });

  it('易支付历史 providerMethod 为空时分别用 alipay/wechat 验签，只接受通过的一种', async () => {
    const { locator } = makeHarness([
      { providerConfigId: OLD_CONFIG_ID, providerMethod: null },
    ]);
    const verifier = adapter();
    const seen: Array<string | undefined> = [];
    verifier.verifyNotification.mockImplementation(
      async (args: { expectedPaymentMethod?: string }) => {
        seen.push(args.expectedPaymentMethod);
        if (args.expectedPaymentMethod === 'wechat') return ok('wx_trade_1');
        return { ok: false, ackSuccess: false, reason: 'bad sign', rawPayload: '' } as never;
      },
    );

    const resolved = await locator.resolvePlainCanonical(input, verifier as never);

    expect(seen).toEqual(['alipay', 'wechat']);
    expect(resolved.expectedPaymentMethod).toBe('wechat');
    expect(resolved.result.providerTradeNo).toBe('wx_trade_1');
  });
});
