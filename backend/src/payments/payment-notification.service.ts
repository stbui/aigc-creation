import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppError } from '../common/app.exception';
import { sha256Hex } from '../common/crypto';
import { safeJsonOrObject } from '../common/text';
import { PaymentCipher } from './payment-cipher';
import { PaymentConfigService } from './payment-config.service';
import { PaymentNotificationExceptionService } from './payment-notification-exception.service';
import {
  CanonicalNotificationInput,
  PaymentNotificationLocator,
  type VerifiedNotification,
  type HistoricalPaymentRef,
  type ResolvedCanonicalCallback,
} from './payment-notification-locator';
import { PaymentOrderService } from './payment-order.service';
import { getAdapter } from './adapters/registry';
import {
  NotificationResult,
  PaymentAck,
  PaymentAdapter,
  PaymentProviderId,
  VisiblePaymentMethod,
  isVisiblePaymentMethod,
} from './adapters/types';
import type { ResolvedPaymentConfig } from './payment-config.service';

/** 重试退避：1min、5min、15min、1h，最多 8 次 */
const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
const MAX_ATTEMPTS = 8;

export type { CanonicalNotificationInput };

/**
 * 单条回调的同步处理结论。
 *   permanent        业务终态，渠道不必重试；
 *   alreadyProcessed 同一笔支付已由并发回调 / worker 入账，本次只是幂等重放。
 */
interface NotificationOutcome {
  ok: boolean;
  permanent?: boolean;
  alreadyProcessed?: boolean;
  reason?: string;
}

interface PaymentAttemptRef extends HistoricalPaymentRef {
  orderId: string;
  channel: string;
  providerConfigVersion: number | null;
}

interface NotificationMetadata {
  paymentId?: string;
  providerConfigVersion?: number;
  providerInstanceId?: string;
  expectedPaymentMethod?: VisiblePaymentMethod;
}

interface PaymentAttemptResolution {
  payment?: PaymentAttemptRef;
  error?: string;
}

/**
 * 回调收件箱。
 *
 * 顺序不可调换：验签 → 落收件箱 → 同步处理一次 → 回渠道 ack。
 *
 * 为什么先落库再处理：渠道通知是**唯一**能证明「钱到账」的外部事件，
 * 处理过程中进程崩溃时，没有收件箱就只能等渠道重试；有了收件箱，worker
 * 会在重启后补处理。落库前必须验签通过 —— 未验签的报文不能进库，否则
 * 任何人都能往收件箱灌垃圾。
 *
 * 这里只保留收件箱状态机（落库、claim、入账、重试、ack）。验签前的历史
 * 配置定位交给 `PaymentNotificationLocator`，差异落对账交给
 * `PaymentNotificationExceptionService`，两者都在 `PaymentCoreModule` 装配。
 */
@Injectable()
export class PaymentNotificationService {
  private readonly logger = new Logger(PaymentNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cipher: PaymentCipher,
    private readonly configs: PaymentConfigService,
    private readonly orders: PaymentOrderService,
    private readonly locator: PaymentNotificationLocator,
    private readonly exceptions: PaymentNotificationExceptionService,
  ) {}

  /**
   * 规范回调入口：URL 不携带 configId，必须从订单引用的历史 Payment 反查
   * 当时的配置版本并逐个验签。绝不能回落到“该渠道最新配置”，否则轮换密钥后
   * 历史订单会验签失败，甚至可能把同一订单串到另一个实例。
   */
  async ingestCanonical(input: CanonicalNotificationInput): Promise<PaymentAck> {
    const adapter = getAdapter(input.providerId);
    if (!adapter) {
      return {
        status: 404,
        body: JSON.stringify({ code: 'FAIL', message: '未知支付渠道' }),
        contentType: 'application/json; charset=utf-8',
      };
    }

    let resolved: ResolvedCanonicalCallback;
    try {
      resolved =
        input.providerId === 'wechat'
          ? await this.locator.resolveWechatCanonical(input, adapter)
          : await this.locator.resolvePlainCanonical(input, adapter);
    } catch (e) {
      const message = (e as Error)?.message ?? String(e);
      this.logger.warn(`规范回调未通过安全定位 (${input.providerId}): ${message}`);
      return adapter.ack({
        ok: false,
        ackSuccess: false,
        reason: e instanceof AppError ? message : '回调配置无法安全定位',
        rawPayload: '',
      });
    }

    return this.persistVerified(adapter, resolved, input);
  }

  /** 验签通过后的唯一落库与同步处理路径。 */
  private async persistVerified(
    adapter: PaymentAdapter,
    resolved: ResolvedCanonicalCallback,
    input: CanonicalNotificationInput,
  ): Promise<PaymentAck> {
    const { config, result, payment, expectedPaymentMethod } = resolved;
    const digest = sha256Hex(input.rawBody.toString('utf8'));
    const eventId = result.eventId || sha256Hex(`${input.providerId}:${input.rawBody.toString('utf8')}`);

    let row = await this.prisma.paymentNotification.findUnique({
      where: { providerId_providerEventId: { providerId: input.providerId, providerEventId: eventId } },
    });
    if (!row) {
      try {
        row = await this.prisma.paymentNotification.create({
          data: {
            providerId: input.providerId,
            providerEventId: eventId,
            providerConfigId: config.id,
            merchantOrderNo: result.merchantOrderNo,
            payloadDigest: digest,
            payloadCipher: this.cipher.encrypt(input.rawBody.toString('utf8')),
            normalizedJson: JSON.stringify({
              state: result.state,
              providerTradeNo: result.providerTradeNo,
              providerRef: result.providerRef ?? null,
              amountCents: result.amountCents,
              currency: result.currency,
              providerStatus: result.providerStatus,
              reason: result.reason ?? null,
              paidAt: result.paidAt ? result.paidAt.toISOString() : null,
              paymentId: payment?.id ?? null,
              providerConfigVersion: config.version,
              providerInstanceId: config.instanceId,
              expectedPaymentMethod: expectedPaymentMethod ?? null,
            }),
            status: 'pending',
          },
        });
      } catch (e) {
        // 并发同一事件：唯一约束冲突后按已存在处理
        if ((e as { code?: string })?.code !== 'P2002') throw e;
        row = await this.prisma.paymentNotification.findUnique({
          where: { providerId_providerEventId: { providerId: input.providerId, providerEventId: eventId } },
        });
      }
    }

    if (row?.status === 'processed') {
      return adapter.ack(result);
    }

    // 历史 Payment 没有 providerConfigId 时，验签后已经解析出实际配置；
    // 收件箱必须同步成该配置，worker 重试时才能继续精确匹配。
    if (row && row.providerConfigId !== config.id) {
      await this.prisma.paymentNotification.update({
        where: { id: row.id },
        data: { providerConfigId: config.id },
      });
      row = { ...row, providerConfigId: config.id };
    }

    /*
     * 同步处理前先抢占这一行（processing），与 worker 的 `retry()` 抢同一把锁。
     *
     * 不占锁的后果：一条回调在 HTTP 线程处理的同时，worker 每 15 秒的扫描
     * （`status in (pending,failed) && nextAttemptAt <= now`）会把它再处理一遍。
     * 资金侧有 `markPaid` 的条件更新兜底，但 attempts 会虚高、差异记录会重复，
     * 且两条路径可能给出相反的 ack。
     */
    const claimed = await this.prisma.paymentNotification.updateMany({
      where: { id: row!.id, status: { in: ['pending', 'failed'] } },
      data: { status: 'processing', attempts: { increment: 1 } },
    });
    if (claimed.count === 0) {
      const latest = await this.prisma.paymentNotification.findUnique({
        where: { id: row!.id },
        select: { status: true },
      });
      // 已被另一条路径处理完：ack 成功，渠道不必再重试
      if (latest?.status === 'processed') return adapter.ack(result);
      /*
       * 另一条路径正在处理同一事件（并发回调抢占或 worker 重试中）：收件箱
       * 记录已经落库，处理权在对方手里，失败时 worker 会按 nextAttemptAt 补跑。
       * 这里必须 ack 成功，否则渠道会把“已收下”的通知当成失败反复重推，并发
       * 同一笔支付时最终一方只能拿到 400。
       */
      return adapter.ack(result);
    }

    let outcome: NotificationOutcome;
    try {
      outcome = await this.processNotification(row!.id, result);
    } catch (e) {
      /*
       * 异常不能把行留在 processing 等 worker 5 分钟后回收：立即退回可重试状态，
       * 同时 ack 失败让渠道也重试一次 —— 两条通道谁先到都能完成入账。
       */
      const message = ((e as Error)?.message ?? String(e)).slice(0, 200);
      this.logger.error(`回调处理异常 (${input.providerId}): ${message}`);
      await this.prisma.paymentNotification
        .update({
          where: { id: row!.id },
          data: { status: 'failed', nextAttemptAt: new Date(), lastError: message },
        })
        .catch(() => undefined);
      return adapter.ack({
        ok: false,
        ackSuccess: false,
        reason: '回调处理异常',
        rawPayload: '',
      });
    }
    if (outcome.ok) return adapter.ack(result);
    if (outcome.permanent) {
      /*
       * 业务终态（订单不存在 / 金额不符 / 配置不匹配）：差异已落对账，
       * 让渠道停止重试。继续 ack failure 只会让渠道反复轰同一条通知，
       * 而本地已经无法通过重试自动修复。
       */
      return adapter.ack({
        ...result,
        ok: true,
        ackSuccess: true,
        reason: outcome.reason ?? '业务终态',
      });
    }
    /*
     * 已由另一条路径（并发回调 / worker）入账：渠道不必再重试。
     * 终态“已处理”与“本次未处理”对渠道都是完成，必须按成功 ack；
     * 否则并发同一笔支付时会返回 400，渠道反复重推。
     */
    if (outcome.alreadyProcessed) {
      return adapter.ack({
        ...result,
        ok: true,
        ackSuccess: true,
        reason: outcome.reason ?? '通知已处理',
      });
    }
    return adapter.ack({
      ok: false,
      ackSuccess: false,
      reason: outcome.reason ?? '入账失败',
      rawPayload: '',
    });
  }

  /** worker 重试：claim 成功才处理 */
  async retry(notificationId: string): Promise<'processed' | 'retry' | 'dead'> {
    const now = new Date();
    const claimed = await this.prisma.paymentNotification.updateMany({
      where: {
        id: notificationId,
        status: { in: ['pending', 'failed'] },
        nextAttemptAt: { lte: now },
      },
      data: { status: 'processing', attempts: { increment: 1 } },
    });
    if (claimed.count === 0) return 'retry';

    const row = await this.prisma.paymentNotification.findUnique({ where: { id: notificationId } });
    if (!row) return 'dead';

    let result: NotificationResult;
    try {
      const normalized = JSON.parse(row.normalizedJson || '{}') as {
        state?: 'paid' | 'closed' | 'pending' | 'failed';
        providerTradeNo?: string;
        providerRef?: string | null;
        amountCents?: number;
        currency?: string;
        providerStatus?: string;
        reason?: string | null;
        paidAt?: string | null;
      };
      if (!normalized.state) throw new Error('收件箱缺少归一化支付状态');
      result = {
        ok: true,
        eventId: row.providerEventId,
        merchantOrderNo: row.merchantOrderNo,
        providerTradeNo: normalized.providerTradeNo ?? '',
        providerRef: normalized.providerRef ?? undefined,
        amountCents: normalized.amountCents ?? -1,
        currency: (normalized.currency as 'CNY' | 'USD') ?? 'CNY',
        state: normalized.state,
        ...(normalized.paidAt ? { paidAt: new Date(normalized.paidAt) } : {}),
        providerStatus: normalized.providerStatus ?? 'SUCCESS',
        ackSuccess: true,
        ...(normalized.reason ? { reason: normalized.reason } : {}),
        rawPayload: this.cipher.decrypt(row.payloadCipher),
      };
    } catch (e) {
      await this.markFailed(notificationId, `收件箱数据损坏: ${(e as Error).message}`);
      return 'dead';
    }

    let outcome: { ok: boolean; permanent?: boolean; reason?: string };
    try {
      outcome = await this.processNotification(notificationId, result);
    } catch (e) {
      // 行已被 claim 成 processing，不能让未预期异常把它锁死到租约回收。
      const message = ((e as Error)?.message ?? String(e)).slice(0, 200);
      this.logger.error(`通知重试异常 ${notificationId}: ${message}`);
      await this.prisma.paymentNotification
        .updateMany({
          where: { id: notificationId, status: 'processing' },
          data: { status: 'failed', nextAttemptAt: new Date(), lastError: message },
        })
        .catch(() => undefined);
      return 'retry';
    }
    if (outcome.ok) return 'processed';
    if (outcome.permanent) {
      await this.markFailed(notificationId, outcome.reason ?? '永久失败');
      return 'dead';
    }
    return 'retry';
  }

  // ── 内部 ────────────────────────────────────────────────────────

  private notificationMetadata(normalizedJson: string): NotificationMetadata {
    const raw = safeJsonOrObject(normalizedJson);
    const paymentId =
      typeof raw.paymentId === 'string' && raw.paymentId.trim()
        ? raw.paymentId.trim()
        : undefined;
    const providerConfigVersion =
      typeof raw.providerConfigVersion === 'number' &&
      Number.isInteger(raw.providerConfigVersion)
        ? raw.providerConfigVersion
        : undefined;
    const providerInstanceId =
      typeof raw.providerInstanceId === 'string' && raw.providerInstanceId.trim()
        ? raw.providerInstanceId.trim()
        : undefined;
    const expectedPaymentMethod = isVisiblePaymentMethod(
      raw.expectedPaymentMethod,
    )
      ? raw.expectedPaymentMethod
      : undefined;
    return {
      ...(paymentId ? { paymentId } : {}),
      ...(providerConfigVersion !== undefined ? { providerConfigVersion } : {}),
      ...(providerInstanceId ? { providerInstanceId } : {}),
      ...(expectedPaymentMethod ? { expectedPaymentMethod } : {}),
    };
  }

  /**
   * 收件箱只保存验签后的元数据，worker 重试时也不能重新猜测 Payment。
   * 优先使用验签时锁定的 paymentId；旧记录则按订单、渠道、配置版本、
   * providerRef 与实例/支付方式精确筛选。多个候选无法消歧时永久拒绝。
   */
  private async resolvePaymentAttempt(
    orderId: string,
    providerId: string,
    providerConfigId: string,
    result: Extract<NotificationResult, { ok: true }>,
    metadata: NotificationMetadata,
  ): Promise<PaymentAttemptResolution> {
    const select = {
      id: true,
      orderId: true,
      channel: true,
      providerConfigId: true,
      providerConfigVersion: true,
      providerInstanceId: true,
      providerMethod: true,
      providerRef: true,
      payTransactionId: true,
      status: true,
      createdAt: true,
    } as const;
    const providerRef = result.providerRef?.trim() || undefined;

    if (metadata.paymentId) {
      const payment = await this.prisma.payment.findUnique({
        where: { id: metadata.paymentId },
        select,
      });
      if (!payment) {
        return { error: `回执锁定的支付尝试 ${metadata.paymentId} 不存在` };
      }
      return this.validatePaymentAttempt(
        payment,
        orderId,
        providerId,
        providerConfigId,
        providerRef,
        result.providerTradeNo,
        metadata,
      );
    }

    const candidates = await this.prisma.payment.findMany({
      where: {
        orderId,
        channel: providerId,
        OR: [
          { providerConfigId },
          { providerConfigId: null },
        ],
        ...(providerRef ? { providerRef } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select,
    });
    if (candidates.length === 0) {
      return {
        error: providerRef
          ? `回调渠道单据号 ${providerRef} 未匹配到支付尝试，禁止回落到最新支付记录`
          : '回调未匹配到同订单、渠道和配置版本的支付尝试',
      };
    }

    const validated = candidates
      .map((payment) =>
        this.validatePaymentAttempt(
          payment,
          orderId,
          providerId,
          providerConfigId,
          providerRef,
          result.providerTradeNo,
          metadata,
        ),
      )
      .filter((item): item is { payment: PaymentAttemptRef } => Boolean(item.payment));
    if (validated.length === 0) {
      return { error: '支付尝试的配置版本、实例或支付方式与验签结果不一致' };
    }

    const exactTrade = result.providerTradeNo
      ? validated.filter(
          (item) => item.payment.payTransactionId === result.providerTradeNo,
        )
      : [];
    if (exactTrade.length === 1) return exactTrade[0];
    if (exactTrade.length > 1) {
      return { error: '渠道交易号匹配到多个支付尝试，拒绝处理' };
    }

    const pending = validated.filter((item) => item.payment.status === 'pending');
    if (pending.length === 1) return pending[0];
    if (pending.length > 1) {
      return { error: '回调匹配到多个待支付尝试，无法安全确定归属' };
    }
    if (validated.length === 1) return validated[0];
    return { error: '回调匹配到多个历史支付尝试，无法安全确定归属' };
  }

  private validatePaymentAttempt(
    payment: PaymentAttemptRef,
    orderId: string,
    providerId: string,
    providerConfigId: string,
    providerRef: string | undefined,
    providerTradeNo: string,
    metadata: NotificationMetadata,
  ): PaymentAttemptResolution {
    if (payment.orderId !== orderId || payment.channel !== providerId) {
      return { error: '支付尝试与回调订单或渠道不一致' };
    }
    if (
      payment.providerConfigId !== null &&
      payment.providerConfigId !== providerConfigId
    ) {
      return { error: '支付尝试与回调配置版本不一致' };
    }
    if (
      metadata.providerConfigVersion !== undefined &&
      payment.providerConfigVersion !== null &&
      payment.providerConfigVersion !== metadata.providerConfigVersion
    ) {
      return { error: '支付尝试与回调配置版本不一致' };
    }
    if (
      metadata.providerInstanceId &&
      payment.providerInstanceId &&
      payment.providerInstanceId !== metadata.providerInstanceId
    ) {
      return { error: '支付尝试与回调服务商实例不一致' };
    }
    if (
      metadata.expectedPaymentMethod &&
      payment.providerMethod &&
      payment.providerMethod !== metadata.expectedPaymentMethod
    ) {
      return { error: '支付尝试与回调支付方式不一致' };
    }
    if (providerRef && payment.providerRef !== providerRef) {
      return { error: '支付尝试与回调渠道单据号不一致' };
    }
    if (
      payment.payTransactionId &&
      providerTradeNo &&
      payment.payTransactionId !== providerTradeNo
    ) {
      return { error: '支付尝试与回调渠道交易号不一致' };
    }
    return { payment };
  }

  private async processNotification(
    notificationId: string,
    result: Extract<NotificationResult, { ok: true }>,
  ): Promise<NotificationOutcome> {
    const row = await this.prisma.paymentNotification.findUnique({ where: { id: notificationId } });
    if (!row) return { ok: false, permanent: true, reason: '收件箱记录不存在' };
    const metadata = this.notificationMetadata(row.normalizedJson);
    const exceptionInstanceId = metadata.providerInstanceId ?? 'default';

    if (result.state !== 'paid') {
      try {
        return await this.applyNonPaidResult(
          notificationId,
          row,
          result,
          metadata,
        );
      } catch (e) {
        const message = (e as Error)?.message ?? String(e);
        await this.scheduleRetry(notificationId, message);
        return { ok: false, reason: message };
      }
    }

    const order = await this.prisma.order.findUnique({ where: { orderNo: row.merchantOrderNo } });
    if (!order) {
      await this.exceptions.recordException({
        providerId: row.providerId,
        providerInstanceId: exceptionInstanceId,
        merchantOrderNo: row.merchantOrderNo,
        providerTradeNo: result.providerTradeNo,
        amountCents: result.amountCents,
        currency: result.currency,
        result: 'local_order_not_found',
        detail: '渠道回调的商户订单号在本地不存在',
      });
      // 永久失败：本地没有这笔单，重试一万次也不会有
      await this.markFailed(notificationId, '订单不存在');
      return { ok: false, permanent: true, reason: '订单不存在' };
    }

    /*
     * 回调必须能匹配到**任意一次**支付尝试，而不只是订单当前绑定的渠道。
     * 用户可能先发起支付宝、后改选微信；订单上的 channel/config 是最后一次，
     * 但他实际付款的可能是更早那次。只看订单级配置会把已收款回调判成不一致。
     *
     * PayPal/Stripe 在同一订单下会有多个独立渠道单据 id。回调带了
     * providerRef 时必须精确命中对应 Payment，绝不能退化为「同渠道最新一条」，
     * 否则旧 Session 的回调会被记到新 Session 上，查单和退款随后都会串单。
     */
    const providerRef = result.providerRef?.trim() || undefined;
    const attemptResolution = await this.resolvePaymentAttempt(
      order.id,
      row.providerId,
      row.providerConfigId,
      result,
      metadata,
    );
    const attempt = attemptResolution.payment;
    if (!attempt) {
      const detail =
        attemptResolution.error ??
        '回调未精确匹配到支付尝试，禁止回落到同渠道最新支付记录';
      await this.exceptions.recordException({
        providerId: row.providerId,
        providerInstanceId: exceptionInstanceId,
        orderId: order.id,
        merchantOrderNo: row.merchantOrderNo,
        providerTradeNo: result.providerTradeNo,
        amountCents: result.amountCents,
        currency: result.currency,
        result: 'credit_failed',
        detail,
      });
      await this.markFailed(notificationId, detail);
      return { ok: false, permanent: true, reason: detail };
    }
    try {
      let defaultConfig: ResolvedPaymentConfig | undefined;
      const getDefaultConfig = async (): Promise<ResolvedPaymentConfig> => {
        defaultConfig ??= await this.configs.byId(row.providerConfigId);
        return defaultConfig;
      };
      const providerInstanceId =
        attempt.providerInstanceId ??
        metadata.providerInstanceId ??
        (await getDefaultConfig()).instanceId;
      const providerConfigVersion =
        metadata.providerConfigVersion ??
        attempt.providerConfigVersion ??
        (await getDefaultConfig()).version;
      const providerMethod =
        metadata.expectedPaymentMethod ??
        (attempt?.providerMethod && isVisiblePaymentMethod(attempt.providerMethod)
          ? attempt.providerMethod
          : undefined);
      const applied = await this.orders.applyPaymentResult({
        orderId: order.id,
        providerId: row.providerId as PaymentProviderId,
        configId: attempt.providerConfigId ?? row.providerConfigId,
        providerConfigVersion,
        paymentMethod: providerMethod,
        paymentId: attempt.id,
        providerInstanceId,
        tradeNo: result.providerTradeNo,
        amountCents: result.amountCents,
        currency: result.currency,
        paidAt: result.paidAt ?? new Date(),
        providerStatus: result.providerStatus,
        rawPayload: result.rawPayload,
        providerRef,
      });
      if (attempt) {
        await this.prisma.payment.update({
          where: { id: attempt.id },
          data: {
            providerConfigId: attempt.providerConfigId ?? row.providerConfigId,
            providerConfigVersion,
            providerInstanceId,
            ...(providerMethod ? { providerMethod } : {}),
          },
        });
      }
      const alreadyProcessed = applied.idempotentHit && !applied.applied;
      await this.markProcessed(notificationId, {
        applied: applied.applied,
        idempotentHit: applied.idempotentHit,
      });
      await this.prisma.paymentNotification.update({
        where: { id: notificationId },
        data: { orderId: order.id },
      });
      return alreadyProcessed ? { ok: true, alreadyProcessed: true } : { ok: true };
    } catch (e) {
      const err = e as AppError;
      const message = err?.message ?? String(e);
      if (err instanceof AppError && err.getStatus() === 409) {
        // 金额/币种/交易号/状态不符：这是业务终态, 必须落差异并让渠道停止重试
        const resultKind = message.includes('金额')
          ? 'amount_mismatch'
          : message.includes('交易号')
            ? 'duplicate_charge'
            : 'credit_failed';
        await this.exceptions.recordException({
          providerId: row.providerId,
          providerInstanceId:
            attempt.providerInstanceId ??
            metadata.providerInstanceId ??
            'default',
          orderId: order.id,
          merchantOrderNo: row.merchantOrderNo,
          providerTradeNo: result.providerTradeNo,
          amountCents: result.amountCents,
          currency: result.currency,
          result: resultKind,
          detail: message,
        });
        await this.markFailed(notificationId, message);
        return { ok: false, permanent: true, reason: message };
      }
      // 基础设施失败：ack 失败让渠道重试，worker 也会补
      await this.scheduleRetry(notificationId, message);
      return { ok: false, reason: message };
    }
  }

  /**
   * 非成功结果只更新对应支付尝试，不动订单终态，也不触发入账。
   * 支付尝试仍保持 pending 时允许用户重新发起；已成功的 Payment 绝不被
   * 迟到的 failed/closed 事件覆盖。
   */
  private async applyNonPaidResult(
    notificationId: string,
    row: {
      providerId: string;
      providerConfigId: string;
      merchantOrderNo: string;
    },
    result: VerifiedNotification,
    metadata: NotificationMetadata,
  ): Promise<{ ok: boolean; permanent?: boolean; reason?: string }> {
    const order = await this.prisma.order.findUnique({
      where: { orderNo: row.merchantOrderNo },
      select: { id: true, status: true },
    });
    if (!order) {
      await this.markProcessed(notificationId, { state: result.state });
      return { ok: true };
    }

    const attemptResolution = await this.resolvePaymentAttempt(
      order.id,
      row.providerId,
      row.providerConfigId,
      result,
      metadata,
    );
    const attempt = attemptResolution.payment;
    if (!attempt) {
      // 非资金事件无法定位尝试时不制造异常单，但保留日志和回执状态。
      this.logger.warn(
        `非成功回调未匹配到支付尝试 (${row.providerId}/${row.merchantOrderNo}/${result.state}): ${attemptResolution.error ?? 'unknown'}`,
      );
      await this.markProcessed(notificationId, {
        state: result.state,
        paymentMatched: false,
      });
      return { ok: true };
    }

    if (result.state !== 'pending' && attempt.status === 'pending') {
      const reason =
        result.reason ??
        (result.state === 'failed' ? '渠道确认支付失败' : '渠道确认支付已关闭');
      await this.prisma.payment.updateMany({
        where: { id: attempt.id, status: 'pending' },
        data: {
          status: result.state === 'failed' ? 'failed' : 'closed',
          providerStatus: result.providerStatus,
          rawPayload: result.rawPayload,
          lastError: reason,
          message: reason,
          ...(result.state === 'closed' ? { closedAt: new Date() } : {}),
        },
      });
      await this.prisma.order.updateMany({
        where: { id: order.id, status: 'pending' },
        data: { lastError: reason, lastQueriedAt: new Date() },
      });
    }

    await this.markProcessed(notificationId, {
      state: result.state,
      paymentId: attempt.id,
      paymentStatus: result.state === 'pending' ? attempt.status : result.state,
    });
    return { ok: true };
  }

  private async markProcessed(id: string, extra: Record<string, unknown> = {}): Promise<void> {
    const row = await this.prisma.paymentNotification.findUnique({ where: { id } });
    const merged = { ...safeJsonOrObject(row?.normalizedJson), ...extra };
    await this.prisma.paymentNotification.update({
      where: { id },
      data: {
        status: 'processed',
        processedAt: new Date(),
        lastError: null,
        normalizedJson: JSON.stringify(merged),
      },
    });
  }

  private async markFailed(id: string, error: string): Promise<void> {
    await this.prisma.paymentNotification.update({
      where: { id },
      data: {
        status: 'failed',
        lastError: error.slice(0, 200),
        // 永久失败推到远期, 避免 worker 每 15 秒重试
        nextAttemptAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      },
    });
  }

  private async scheduleRetry(id: string, error: string): Promise<void> {
    const row = await this.prisma.paymentNotification.findUnique({ where: { id } });
    const attempts = row?.attempts ?? 0;
    if (attempts >= MAX_ATTEMPTS) {
      await this.markFailed(id, `重试 ${attempts} 次仍失败: ${error}`);
      return;
    }
    const delay = BACKOFF_MS[Math.min(attempts, BACKOFF_MS.length - 1)];
    await this.prisma.paymentNotification.update({
      where: { id },
      data: {
        status: 'failed',
        lastError: error.slice(0, 200),
        nextAttemptAt: new Date(Date.now() + delay),
      },
    });
  }
}



