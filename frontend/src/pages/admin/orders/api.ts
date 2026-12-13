/**
 * 订单管理的接口入口 —— 目录内文件的唯一外部接口来源。
 *
 * 列表、核销、退款与退款核销在本文件实现；向渠道查单 / 关单属于支付域，
 * 从 `src/lib/api` 转入后原样转出。
 */

import { adminPaymentOrdersApi, request, toQuery } from '../../../lib/api';
import type { AdminOrderDetail, AdminOrderListResult, BatchSummary, Order } from './types';

export { ApiError } from '../../../lib/api';

export type RefundConfirmationResult =
  | {
      refundId: string;
      state: 'succeeded';
      pending: false;
      refundedCents: number;
      fullyRefunded: boolean;
      membershipTerminated: boolean;
      creditsReclaimed: number;
      creditsUnreclaimable: number;
      creditsExpired: number;
      detail: Array<{ lotId: string; taken: number }>;
      invoiceFollowUp: {
        invoiceId: string;
        invoiceNo: string;
        status: 'pending' | 'issued';
        message: string;
      } | null;
    }
  | {
      refundId: string;
      orderId: string;
      state: 'failed';
      pending: false;
      refundedCents: number;
    };

/**
 * 支付域的两个订单动作。
 *
 * 它们与订单管理读写同一张 `Order` 表（支付域的「支付订单」就是商品订单），
 * 因此统一收在订单页，不再单独维护一个只读的支付订单列表。查单只认渠道已
 * 发生的事实，关单不退款 —— 退款仍走本文件下方的 `refund`。
 */
export const adminOrderPaymentApi = {
  /** 向渠道查单：已支付则立即入账，否则不动本地状态 */
  query: (id: string) => adminPaymentOrdersApi.query(id),

  /** 关单：只停止未支付订单继续挂着，不会退款 */
  close: (id: string) => adminPaymentOrdersApi.close(id),
};

export const adminOrdersApi = {
  list: (
    params: {
      status?: string;
      orderNo?: string;
      email?: string;
      channel?: string;
      /** processing / failed / succeeded —— 退款状态挂在 Refund 行上 */
      refundState?: string;
      /** 商品维度：只回买过该商品的订单（商品卡「N 单」深链） */
      productId?: string;
      from?: string;
      to?: string;
      userId?: string;
      page?: number;
      pageSize?: number;
      sort?: string;
    } = {},
  ) => request<AdminOrderListResult>(`/admin/orders${toQuery(params)}`),

  detail: (id: string) => request<AdminOrderDetail>(`/admin/orders/${id}`),

  /**
   * 手工核销: 线下转账/渠道掉单时由财务确认。
   *
   * 幂等 —— 重复点击返回 idempotentHit=true 而非重复发积分。
   * 交易号用 `MANUAL-<管理员>-<时间戳>` 由后端生成, 不与渠道流水混在一起。
   *
   * `note` 是核销依据（线下转账凭证号 / 渠道商户后台查到的交易号）。人工入账
   * 没有渠道报文，这段文字会写进支付流水并在详情里展示，是事后唯一的凭据。
   */
  markPaid: (id: string, note?: string) =>
    request<{ order: Order; idempotentHit: boolean; message?: string }>(
      `/admin/orders/${id}/mark-paid`,
      { method: 'POST', body: note?.trim() ? { note: note.trim() } : {} },
    ),

  /**
   * 退款。金额不得超过实付 - 已退, 原因必填 (后端校验)。
   *
   * 2026-10-22 起退款会**真的调渠道** (`alipay.trade.refund` /
   * 微信 v3 refunds)。故返回值多了一个 `state`:
   *   succeeded  渠道已退 — credits 字段才是真结果
   *   processing 渠道受理但异步处理中 — 订单与积分**都没动**, 需人工到渠道后台确认
   *
   * 渠道失败时后端抛 502 (50302), 这里走 catch, 不会返回本结构。
   *
   * 返回里区分 creditsReclaimed / creditsUnreclaimable / creditsExpired：已消耗和已过期未使用的份额都扣不回来，必须分别展示。
   */
  refund: (id: string, amountCents: number, reason: string) =>
    request<{
      refundId: string;
      state: 'succeeded' | 'processing';
      pending: boolean;
      refundedCents: number;
      fullyRefunded: boolean;
      creditsReclaimed: number;
      creditsUnreclaimable: number;
      creditsExpired: number;
      membershipTerminated: boolean;
      invoiceFollowUp: {
        invoiceId: string;
        invoiceNo: string;
        status: 'pending' | 'issued';
        message: string;
      } | null;
      message?: string;
    }>(`/admin/orders/${id}/refund`, {
      method: 'POST',
      body: { amountCents, reason },
    }),

  /** 批量核销。 */
  batchMarkPaid: (ids: string[]) =>
    request<BatchSummary<{ orderId: string; idempotentHit: boolean }>>('/admin/orders/batch', {
      method: 'POST',
      body: { ids, action: 'mark_paid' },
    }),

  /** 安全删除：后端仅允许无支付/退款/积分/会员等业务记录的待支付或已取消订单。 */
  remove: (id: string) =>
    request<{ id: string; orderNo: string }>(`/admin/orders/${id}`, {
      method: 'DELETE',
    }),

  /**
   * 异步退款最终人工核销。
   *
   * `succeeded` 会原子扣回积分并推进订单；`failed` 只关闭退款单，订单与
   * 积分不变。两种结果都必须填写依据，供事后追溯。
   */
  confirmRefund: (
    orderId: string,
    refundId: string,
    payload: {
      outcome: 'succeeded' | 'failed';
      providerRefundId?: string;
      reason: string;
    },
  ) =>
    request<RefundConfirmationResult>(`/admin/orders/${orderId}/refunds/${refundId}/confirm`, {
      method: 'POST',
      body: payload,
    }),
};
