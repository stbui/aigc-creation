import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentExceptionService } from './payment-exception.service';
import { shanghaiDateKey } from './payment-config.util';

export interface NotificationExceptionInput {
  providerId: string;
  providerInstanceId?: string;
  orderId?: string;
  merchantOrderNo: string;
  providerTradeNo: string;
  amountCents: number;
  currency: string;
  result: string;
  detail: string;
}

/**
 * 回调侧的差异落库。
 *
 * 对账明细是运行快照；另建不会随下一次运行消失的补偿单。已取消订单若能
 * 精确匹配到成功支付流水，立即尝试原路退款；否则转人工。
 *
 * 差异落库是保障资金可追踪的关键路径。吞掉异常会让渠道停止重试，却留下
 * 没有异常单/退款任务的真实扣款，因此这里失败必须向上游抛出。
 */
@Injectable()
export class PaymentNotificationExceptionService {
  private readonly logger = new Logger(PaymentNotificationExceptionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly exceptions: PaymentExceptionService,
  ) {}

  /** 回调侧的差异落到新对账体系，让财务在「支付对账」页能看见 */
  async recordException(input: NotificationExceptionInput): Promise<void> {
    try {
      const providerInstanceId = input.providerInstanceId || 'default';
      const billDate = shanghaiDateKey(new Date());
      let run = await this.prisma.paymentReconciliationRun.findFirst({
        where: {
          providerId: input.providerId,
          providerInstanceId,
          billDate,
          source: 'notification',
          status: 'completed',
        },
        orderBy: { attempt: 'desc' },
      });
      if (!run) {
        const max = await this.prisma.paymentReconciliationRun.aggregate({
          where: { providerId: input.providerId, providerInstanceId, billDate },
          _max: { attempt: true },
        });
        run = await this.prisma.paymentReconciliationRun.create({
          data: {
            providerId: input.providerId,
            providerInstanceId,
            billDate,
            attempt: (max._max.attempt ?? 0) + 1,
            source: 'notification',
            status: 'completed',
            completedAt: new Date(),
            error: null,
          },
        });
      }
      await this.prisma.paymentReconciliationItem.upsert({
        where: {
          runId_merchantOrderNo_providerTradeNo: {
            runId: run.id,
            merchantOrderNo: input.merchantOrderNo,
            providerTradeNo: input.providerTradeNo,
          },
        },
        create: {
          runId: run.id,
          providerId: input.providerId,
          orderId: input.orderId,
          merchantOrderNo: input.merchantOrderNo,
          providerTradeNo: input.providerTradeNo,
          amountCents: input.amountCents,
          currency: input.currency,
          result: input.result,
          detail: input.detail.slice(0, 200),
        },
        update: { result: input.result, detail: input.detail.slice(0, 200) },
      });

      // 对账明细是运行快照；另建不会随下一次运行消失的补偿单。
      // 已取消订单若能精确匹配到成功支付流水，立即尝试原路退款。
      const order = input.orderId
        ? await this.prisma.order.findUnique({ where: { id: input.orderId }, select: { status: true } })
        : await this.prisma.order.findUnique({ where: { orderNo: input.merchantOrderNo }, select: { status: true } });
      if (order?.status === 'cancelled' && input.providerTradeNo) {
        await this.exceptions.autoRefundCancelledPayment({
          providerId: input.providerId,
          merchantOrderNo: input.merchantOrderNo,
          providerTradeNo: input.providerTradeNo,
          amountCents: input.amountCents,
          currency: input.currency,
          detail: input.detail,
        });
      } else {
        await this.exceptions.recordManual({
          providerId: input.providerId,
          orderId: input.orderId,
          merchantOrderNo: input.merchantOrderNo,
          providerTradeNo: input.providerTradeNo,
          amountCents: input.amountCents,
          currency: input.currency,
          kind: input.result,
          detail: input.detail,
        });
      }
      const counts = await this.prisma.paymentReconciliationItem.groupBy({
        by: ['result'],
        where: { runId: run.id },
        _count: { _all: true },
      });
      const total = counts.reduce((sum, c) => sum + c._count._all, 0);
      const matched = counts.find((c) => c.result === 'matched')?._count._all ?? 0;
      const recovered = counts.find((c) => c.result === 'recovered')?._count._all ?? 0;
      await this.prisma.paymentReconciliationRun.update({
        where: { id: run.id },
        data: {
          totalItems: total,
          matchItems: matched,
          recoveredItems: recovered,
          errorItems: total - matched - recovered,
        },
      });
    } catch (e) {
      this.logger.error(`回调差异写入失败 (${input.providerId}/${input.merchantOrderNo}): ${(e as Error).message}`);
      throw e;
    }
  }
}

