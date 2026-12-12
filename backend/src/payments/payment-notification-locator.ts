import { Injectable, Logger } from '@nestjs/common';
import { AppError } from '../common/app.exception';
import { PrismaService } from '../prisma/prisma.service';
import { decryptWechatResource } from './adapters/wechat.adapter';
import type { NotificationResult } from './adapters/types';
import {
  isVisiblePaymentMethod,
  type PaymentAdapter,
  type PaymentProviderId,
  type VisiblePaymentMethod,
} from './adapters/types';
import type { ResolvedPaymentConfig } from './payment-config.service';
import { PaymentConfigService } from './payment-config.service';

export interface CanonicalNotificationInput {
  providerId: PaymentProviderId;
  headers: Record<string, string | string[] | undefined>;
  rawBody: Buffer;
  body: Record<string, unknown>;
}

export type VerifiedNotification = Extract<NotificationResult, { ok: true }>;

export interface HistoricalPaymentRef {
  id: string;
  providerConfigId: string | null;
  providerInstanceId: string | null;
  providerMethod: string | null;
  providerRef: string | null;
  payTransactionId: string | null;
  status: string;
  createdAt: Date;
}

export interface ResolvedHistoricalPayment {
  payment: HistoricalPaymentRef;
  config: ResolvedPaymentConfig;
}

export interface ResolvedCanonicalCallback {
  config: ResolvedPaymentConfig;
  result: VerifiedNotification;
  expectedPaymentMethod?: VisiblePaymentMethod;
  /** 验签后精确定位的 Payment，用于把历史空配置/空支付方式回填。 */
  payment?: HistoricalPaymentRef;
}

export interface VerifiedCandidate extends ResolvedCanonicalCallback {
  payments: HistoricalPaymentRef[];
}

function wechatResourceOf(body: Record<string, unknown>): {
  ciphertext: string;
  nonce: string;
  associated_data?: string;
} | null {
  const resource = recordOf(body.resource);
  const ciphertext = stringOf(resource?.ciphertext);
  const nonce = stringOf(resource?.nonce);
  if (!ciphertext || !nonce) return null;
  const associatedData = stringOf(resource?.associated_data);
  return {
    ciphertext,
    nonce,
    ...(associatedData ? { associated_data: associatedData } : {}),
  };
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringOf(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * 规范回调的安全定位：验签前不能信任回调正文里的身份字段，必须先从本地
 * 订单反查**该订单实际引用过**的历史配置，再逐个验签。
 *
 * 这些逻辑只依赖 prisma 与历史配置，不碰收件箱、账单与订单状态，
 * 因此与收件箱处理链路（`PaymentNotificationService`）分开维护。
 */
@Injectable()
export class PaymentNotificationLocator {
  private readonly logger = new Logger(PaymentNotificationLocator.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configs: PaymentConfigService,
  ) {}

  contextOf(config: ResolvedPaymentConfig) {
    return {
      providerId: config.providerId,
      configId: config.id,
      configVersion: config.version,
      values: config.values,
    };
  }

  /**
   * EasyPay / 支付宝 / Stripe 的订单号在明文中。先由订单找到所有历史
   * Payment.providerConfigId，再逐个验签；多个配置同时验签通过且无法用
   * providerRef / 交易号消歧时拒绝。
   */
  async resolvePlainCanonical(
    input: CanonicalNotificationInput,
    adapter: PaymentAdapter,
  ): Promise<ResolvedCanonicalCallback> {
    const merchantOrderNo = plainCallbackOrderNo(input.providerId, input.body);
    if (!merchantOrderNo) {
      throw new AppError(40001, '回调缺少商户订单号，拒绝处理', 400);
    }
    const providerRef = callbackProviderRef(input.providerId, input.body);
    if ((input.providerId === 'epay' || input.providerId === 'stripe') && !providerRef) {
      throw new AppError(40001, '回调缺少渠道单据号，拒绝处理', 400);
    }

    const order = await this.prisma.order.findUnique({
      where: { orderNo: merchantOrderNo },
      select: { id: true, providerInstanceId: true },
    });
    if (!order) throw new AppError(40001, '订单不存在，拒绝处理', 400);

    // 历史 Payment 可能没有 providerConfigId：保留这些候选，按它自己的实例
    // 解析到同渠道最新配置，绝不能因此跨渠道或跨实例试配置。
    const loaded = (await this.prisma.payment.findMany({
      where: {
        orderId: order.id,
        channel: input.providerId,
      },
      select: {
        id: true,
        providerConfigId: true,
        providerInstanceId: true,
        providerMethod: true,
        providerRef: true,
        payTransactionId: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    })) as HistoricalPaymentRef[];

    let payments = loaded;
    if (input.providerId === 'epay' || input.providerId === 'stripe') {
      payments = payments.filter((payment) => payment.providerRef === providerRef);
    }
    if (payments.length === 0) {
      throw new AppError(40001, '未找到对应的历史支付尝试，拒绝处理', 400);
    }

    const resolvedPayments = await this.resolveHistoricalPayments(
      payments,
      input.providerId,
      order.providerInstanceId,
    );
    if (resolvedPayments.length === 0) {
      throw new AppError(40001, '历史支付尝试无法解析到同渠道配置，拒绝处理', 400);
    }

    const configs = uniqueResolvedConfigs(resolvedPayments);
    const successes: VerifiedCandidate[] = [];
    for (const config of configs) {
      const configPayments = resolvedPayments
        .filter((item) => item.config.id === config.id)
        .map((item) => item.payment);
      if (configPayments.length === 0) continue;

      const knownMethods = Array.from(
        new Set(
          configPayments
            .map((payment) => payment.providerMethod)
            .filter((value): value is VisiblePaymentMethod =>
              isVisiblePaymentMethod(value),
            ),
        ),
      );
      /*
       * EasyPay 的历史 providerMethod 可能为空。此时用同一配置分别尝试
       * alipay/wechat；channel type 参与 MD5，错误 type 会自然验签失败，
       * 绝不信任回调 body 的 type 自证。
       */
      const expectedMethods: Array<VisiblePaymentMethod | undefined> =
        input.providerId !== 'epay'
          ? [undefined]
          : knownMethods.length > 0
            ? knownMethods
            : ['alipay', 'wechat'];

      for (const expectedPaymentMethod of expectedMethods) {
        try {
          const result = await adapter.verifyNotification({
            config: this.contextOf(config),
            headers: input.headers,
            rawBody: input.rawBody,
            body: input.body,
            ...(expectedPaymentMethod ? { expectedPaymentMethod } : {}),
          });
          if (!result.ok || result.merchantOrderNo !== merchantOrderNo) continue;
          successes.push({
            config,
            result,
            payments: configPayments,
            ...(expectedPaymentMethod ? { expectedPaymentMethod } : {}),
          });
        } catch (e) {
          this.logger.warn(
            `规范回调候选配置验签异常 (${input.providerId}/${config.id}): ${(e as Error).message}`,
          );
        }
      }
    }

    return this.chooseUniqueCandidate(input.providerId, successes);
  }

  /**
   * 微信通知正文加密，验签前无法读取订单号：
   *   1. 取所有被 Payment 引用过的微信历史配置；
   *   2. 用各自 APIv3 密钥尝试 AES-GCM 解密；
   *   3. 唯一明文订单号定位订单与历史 Payment；
   *   4. 再用实际配置验签。
   */
  async resolveWechatCanonical(
    input: CanonicalNotificationInput,
    adapter: PaymentAdapter,
  ): Promise<ResolvedCanonicalCallback> {
    const resource = wechatResourceOf(input.body);
    if (!resource) throw new AppError(40001, '微信回调缺少 resource，拒绝处理', 400);

    /*
     * 历史 Payment 可能没有 providerConfigId。先保留全部微信支付尝试，
     * 各自按 providerInstanceId → Order.providerInstanceId → default 解析配置，
     * 再尝试用对应 APIv3 密钥解密。未配置 ID 的 Payment 不能再被过滤掉。
     */
    const references = (await this.prisma.payment.findMany({
      where: { channel: 'wechat' },
      select: {
        id: true,
        providerConfigId: true,
        providerInstanceId: true,
        providerMethod: true,
        providerRef: true,
        payTransactionId: true,
        status: true,
        createdAt: true,
        order: { select: { providerInstanceId: true } },
      },
    })) as Array<HistoricalPaymentRef & { order?: { providerInstanceId: string | null } }>;
    const referenceResolutions = await this.resolveHistoricalPayments(
      references,
      'wechat',
      null,
    );
    const configs = uniqueResolvedConfigs(referenceResolutions);
    if (configs.length === 0) {
      throw new AppError(40001, '微信回调查不到历史支付配置，拒绝处理', 400);
    }

    const decrypted: Array<{ config: ResolvedPaymentConfig; orderNo: string }> = [];
    for (const config of configs) {
      try {
        const payload = decryptWechatResource(config.values.apiV3Key ?? '', resource);
        const orderNo = payload.out_trade_no?.trim() ?? '';
        if (orderNo) decrypted.push({ config, orderNo });
      } catch {
        // 历史配置可能属于其他商户；错误密钥无法通过 GCM 认证，继续尝试下一版。
      }
    }
    if (decrypted.length === 0) {
      throw new AppError(40001, '微信回调无法用历史配置解密，拒绝处理', 400);
    }

    const orderNos = Array.from(new Set(decrypted.map((item) => item.orderNo)));
    if (orderNos.length !== 1) {
      throw new AppError(40001, '微信回调解密出多个商户订单号，拒绝处理', 400);
    }
    const merchantOrderNo = orderNos[0];
    const order = await this.prisma.order.findUnique({
      where: { orderNo: merchantOrderNo },
      select: { id: true, providerInstanceId: true },
    });
    if (!order) throw new AppError(40001, '订单不存在，拒绝处理', 400);

    const decryptedConfigIds = new Set(decrypted.map((item) => item.config.id));
    const loaded = (await this.prisma.payment.findMany({
      where: {
        orderId: order.id,
        channel: 'wechat',
      },
      select: {
        id: true,
        providerConfigId: true,
        providerInstanceId: true,
        providerMethod: true,
        providerRef: true,
        payTransactionId: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    })) as HistoricalPaymentRef[];
    const resolvedPayments = (
      await this.resolveHistoricalPayments(
        loaded,
        'wechat',
        order.providerInstanceId,
      )
    ).filter((item) => decryptedConfigIds.has(item.config.id));

    const successes: VerifiedCandidate[] = [];
    for (const item of decrypted) {
      const configPayments = resolvedPayments
        .filter((resolved) => resolved.config.id === item.config.id)
        .map((resolved) => resolved.payment);
      if (configPayments.length === 0) continue;
      try {
        const result = await adapter.verifyNotification({
          config: this.contextOf(item.config),
          headers: input.headers,
          rawBody: input.rawBody,
          body: input.body,
        });
        if (!result.ok || result.merchantOrderNo !== merchantOrderNo) continue;
        successes.push({
          config: item.config,
          result,
          payments: configPayments,
        });
      } catch (e) {
        this.logger.warn(
          `微信规范回调候选配置验签异常 (${item.config.id}): ${(e as Error).message}`,
        );
      }
    }

    return this.chooseUniqueCandidate('wechat', successes);
  }

  async resolveHistoricalPayments(
    payments: Array<
      HistoricalPaymentRef & { order?: { providerInstanceId: string | null } }
    >,
    providerId: PaymentProviderId,
    orderProviderInstanceId: string | null,
  ): Promise<ResolvedHistoricalPayment[]> {
    const configsById = await this.configs.byIds(
      payments
        .map((payment) => payment.providerConfigId)
        .filter((id): id is string => Boolean(id)),
    );
    const fallbackConfigs = new Map<string, ResolvedPaymentConfig | null>();
    const out: ResolvedHistoricalPayment[] = [];
    for (const payment of payments) {
      try {
        let config: ResolvedPaymentConfig | null | undefined;
        if (payment.providerConfigId) {
          config = configsById.get(payment.providerConfigId);
          if (!config) {
            this.logger.warn(
              `历史支付配置不可用 payment=${payment.id} config=${payment.providerConfigId}`,
            );
            continue;
          }
        } else {
          const instanceId =
            payment.providerInstanceId ??
            payment.order?.providerInstanceId ??
            orderProviderInstanceId ??
            'default';
          if (!fallbackConfigs.has(instanceId)) {
            fallbackConfigs.set(
              instanceId,
              await this.configs.resolveForOrder({
                channel: providerId,
                providerConfigId: null,
                providerInstanceId: instanceId,
              }),
            );
          }
          config = fallbackConfigs.get(instanceId);
        }
        if (!config || config.providerId !== providerId) continue;
        out.push({ payment, config });
      } catch (e) {
        this.logger.warn(
          `历史支付配置无法读取 (${providerId}/${payment.id}): ${(e as Error).message}`,
        );
      }
    }
    return out;
  }

  private chooseUniqueCandidate(
    providerId: PaymentProviderId,
    successes: VerifiedCandidate[],
  ): ResolvedCanonicalCallback {
    if (successes.length === 0) {
      throw new AppError(40001, '回调未通过任何历史配置验签，拒绝处理', 400);
    }
    if (successes.length === 1) {
      return this.withMatchedPayment(successes[0]);
    }

    /*
     * 配置轮换但凭据未变时，同一通知可能被多个历史版本验签通过。
     * 只有渠道交易号能唯一命中已落库 Payment 时才可以继续；否则必须拒绝，
     * 不能按时间或实例顺序任选一个。
     */
    const byTradeNo = successes.filter(
      (candidate) =>
        Boolean(candidate.result.providerTradeNo) &&
        candidate.payments.some(
          (payment) => payment.payTransactionId === candidate.result.providerTradeNo,
        ),
    );
    if (byTradeNo.length === 1) {
      return this.withMatchedPayment(byTradeNo[0]);
    }
    throw new AppError(
      40001,
      `${providerId} 回调匹配到多个历史支付配置，拒绝处理`,
      400,
    );
  }

  /**
   * 验签后把回调锁定到唯一 Payment。providerRef / 交易号能精确命中的优先；
   * 微信与支付宝回调没有 providerRef 时，只允许在同一个已验签配置内
   * 唯一命中。仍有多条候选时不在这里按时间猜，交给后续对账转人工。
   */
  private withMatchedPayment(candidate: VerifiedCandidate): ResolvedCanonicalCallback {
    const resultRef = candidate.result.providerRef?.trim();
    let candidates = candidate.payments;
    if (resultRef) {
      candidates = candidates.filter((payment) => payment.providerRef === resultRef);
    }
    const tradeNo = candidate.result.providerTradeNo;
    const exactTrade = tradeNo
      ? candidates.filter((payment) => payment.payTransactionId === tradeNo)
      : [];
    if (exactTrade.length === 1) candidates = exactTrade;
    if (exactTrade.length > 1) return candidate;
    if (candidate.expectedPaymentMethod) {
      const methodMatches = candidates.filter(
        (payment) =>
          payment.providerMethod === null ||
          payment.providerMethod === candidate.expectedPaymentMethod,
      );
      if (methodMatches.length > 0) candidates = methodMatches;
    }
    const pending = candidates.filter((payment) => payment.status === 'pending');
    const pool = pending.length > 0 ? pending : candidates;
    if (pool.length !== 1) return candidate;
    return { ...candidate, payment: pool[0] };
  }
}

function uniqueResolvedConfigs(
  payments: ResolvedHistoricalPayment[],
): ResolvedPaymentConfig[] {
  const byId = new Map<string, ResolvedPaymentConfig>();
  for (const item of payments) {
    if (!byId.has(item.config.id)) byId.set(item.config.id, item.config);
  }
  return Array.from(byId.values());
}

function plainCallbackOrderNo(
  providerId: PaymentProviderId,
  body: Record<string, unknown>,
): string {
  if (providerId === 'epay') return stringOf(body.param);
  if (providerId === 'alipay') return stringOf(body.out_trade_no);
  if (providerId === 'stripe') {
    const session = recordOf(recordOf(body.data)?.object);
    return (
      stringOf(session?.client_reference_id) ||
      stringOf(recordOf(session?.metadata)?.orderNo)
    );
  }
  return '';
}

function callbackProviderRef(
  providerId: PaymentProviderId,
  body: Record<string, unknown>,
): string {
  if (providerId === 'epay') return stringOf(body.orderId);
  if (providerId === 'stripe') return stringOf(recordOf(recordOf(body.data)?.object)?.id);
  return '';
}

