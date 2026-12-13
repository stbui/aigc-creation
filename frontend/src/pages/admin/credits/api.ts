/**
 * 积分账本的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`credits/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 账本与人工调整是本模块自己的端点；用户检索（`adminUsersApi`）由用户页属主，
 * 从其 `api.ts` 转入；幂等键生成（`newIdempotencyKey`）是通用工具，仍从
 * `src/lib/api` 转入。
 */

import { request, toQuery } from '../../../lib/api';
import type {
  AdminBatchAdjustResult,
  AdminCreditLedgerRow,
  AdminCreditListResult,
  AdminCreditLotRow,
} from './types';

export { adminUsersApi } from '../users/api';
export { newIdempotencyKey } from '../../../lib/api';

/** 积分账本 (B-49~B-52) */
export const adminCreditsApi = {
  list: (
    params: {
      userId?: string;
      email?: string;
      status?: 'normal' | 'deleted';
      from?: string;
      to?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) => request<AdminCreditListResult>(`/admin/credits${toQuery(params)}`),

  lots: (userId: string, params: { from?: string; to?: string } = {}) =>
    request<AdminCreditLotRow[]>(`/admin/credits/${userId}/lots${toQuery(params)}`),

  ledger: (
    userId: string,
    params: { type?: string; from?: string; to?: string; limit?: number } = {},
  ) => request<AdminCreditLedgerRow[]>(`/admin/credits/${userId}/ledger${toQuery(params)}`),

  /** 人工调整。备注可选；流水会记录调整人、备注与余额变动。 */
  adjust: (payload: {
    userId: string;
    delta: number;
    reason?: string;
    validDays?: number;
    idempotencyKey?: string;
  }) =>
    request<{ userId: string; balance: number; delta: number }>('/admin/credits/adjust', {
      method: 'POST',
      body: payload,
    }),

  /**
   * 批量调整。逐条独立执行，返回每条结果（一条失败不影响其余）。
   *
   * `idempotencyKey` 由调用方在打开抽屉时生成一次并复用：超时重试时已成功的行会
   * 命中幂等键，不会二次发放。
   */
  batchAdjust: (payload: {
    items: Array<{ userId: string; delta: number; reason?: string }>;
    reason?: string;
    idempotencyKey?: string;
    validDays?: number;
  }) =>
    request<AdminBatchAdjustResult>('/admin/credits/batch-adjust', {
      method: 'POST',
      body: payload,
    }),
};
