/**
 * 财务管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`finance/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request, toQuery } from '../../../lib/api';
import type { FinanceAnalyticsView } from './types';

/** 财务分析（只读聚合）：实收 / 已退 / 净收入，未结算单独列为挂账。 */
export const adminAnalyticsApi = {
  finance: (params: { from?: string; to?: string } = {}) =>
    request<FinanceAnalyticsView>(`/admin/analytics/finance${toQuery(params)}`),
};
