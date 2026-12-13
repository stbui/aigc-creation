/**
 * 工单处理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`tickets/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 * 工单是本模块自己的域（`/admin/tickets`），端点在这里直接落到 `request`。
 */

import { request, toQuery } from '../../../lib/api';
import type {
  AdminTicketAssignee,
  AdminTicketDetail,
  AdminTicketListResult,
  TicketStats,
} from './types';

export const adminTicketsApi = {
  stats: () => request<TicketStats>('/admin/tickets/stats'),

  list: (
    params: {
      status?: string;
      type?: string;
      priority?: string;
      assigneeId?: string;
      /** 用户邮箱：精确匹配 */
      userEmail?: string;
      /** `YYYY-MM-DD`，`from` 起、`to` 含当天 */
      from?: string;
      to?: string;
      q?: string;
      limit?: number;
      offset?: number;
    } = {},
  ) => request<AdminTicketListResult>(`/admin/tickets${toQuery(params)}`),

  detail: (id: string) => request<AdminTicketDetail>(`/admin/tickets/${id}`),

  /** 可指派的启用后台账号 */
  assignees: () => request<AdminTicketAssignee[]>('/admin/tickets/assignees'),

  reply: (id: string, content: string, visibility: 'public' | 'internal' = 'public') =>
    request<AdminTicketDetail>(`/admin/tickets/${id}/replies`, {
      method: 'POST',
      body: { content, visibility },
    }),

  /** 转交：内部备注 + 指派 + processing；不改钱 */
  transfer: (id: string, assigneeId: string, note?: string) =>
    request<AdminTicketDetail>(`/admin/tickets/${id}/transfer`, {
      method: 'POST',
      body: { assigneeId, ...(note?.trim() ? { note: note.trim() } : {}) },
    }),

  /**
   * 流转 / 指派 / 改优先级。
   *
   * `assigneeId: null` = 取消指派（显式传 null 与「不传」语义不同，后端靠这个
   * 区别判断；这里用 payload 原样透传保留它）。
   */
  update: (
    id: string,
    payload: {
      status?: string;
      priority?: string;
      assigneeId?: string | null;
    },
  ) =>
    request<AdminTicketDetail>(`/admin/tickets/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  /** 删除工单。仅 `closed` 可删；回复流随工单一起清理，不动订单与积分。 */
  remove: (id: string) =>
    request<{ id: string; ticketNo: string; deleted: boolean }>(`/admin/tickets/${id}`, {
      method: 'DELETE',
    }),
};
