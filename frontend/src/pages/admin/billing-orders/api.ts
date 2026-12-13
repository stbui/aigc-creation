/**
 * 生成账单的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`billing-orders/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 * 账单查询与人工核对是本页自己的域，端点在这里直接落到 `request`。
 */

import { request, toQuery } from '../../../lib/api';
import type { BillingBatchResolveResult, BillingOrderListResult, BillingOrderView } from './types';

/** 生成账单：只读列表 + 人工核对（`settle` / `refund`，原因必填） */
export const adminBillingOrdersApi = {
  list: (
    params: {
      status?: string;
      userId?: string;
      userEmail?: string;
      taskId?: string;
      model?: string;
      channelId?: string;
      billingMode?: string;
      group?: string;
      from?: string;
      to?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) => request<BillingOrderListResult>(`/admin/billing-orders${toQuery(params)}`),

  get: (id: string) => request<BillingOrderView>(`/admin/billing-orders/${id}`),

  resolve: (id: string, action: 'settle' | 'refund', reason: string) =>
    request<BillingOrderView>(`/admin/billing-orders/${id}/resolve`, {
      method: 'POST',
      body: { action, reason },
    }),

  /** 批量核对：逐条独立处置，返回每条结果 */
  batchResolve: (ids: string[], action: 'settle' | 'refund', reason: string) =>
    request<BillingBatchResolveResult>('/admin/billing-orders/batch-resolve', {
      method: 'POST',
      body: { ids: ids.join(','), action, reason },
    }),
};
