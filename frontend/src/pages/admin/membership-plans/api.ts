/**
 * 会员套餐的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`membership-plans/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 套餐是本模块自己的端点；用户分组（`adminUserGroupsApi`）由用户分组页属主，
 * 从其 `api.ts` 转入后转出。
 */

import { request } from '../../../lib/api';
import type {
  AdminMembershipPlan,
  AdminMembershipPlanList,
  AdminMembershipPlanPayload,
  CreateAdminMembershipPlanPayload,
} from './types';

export { adminUserGroupsApi } from '../user-groups/api';

/** 会员套餐管理：C 端价目表的唯一写入入口 */
export const adminMembershipPlansApi = {
  list: () => request<AdminMembershipPlanList>('/admin/membership-plans'),

  create: (payload: CreateAdminMembershipPlanPayload) =>
    request<AdminMembershipPlan>('/admin/membership-plans', {
      method: 'POST',
      body: payload,
    }),

  update: (id: string, payload: AdminMembershipPlanPayload) =>
    request<AdminMembershipPlan>(`/admin/membership-plans/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  setStatus: (id: string, status: 'active' | 'offline') =>
    request<AdminMembershipPlan>(`/admin/membership-plans/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  remove: (id: string) =>
    request<{ id: string; code: string; name: string }>(`/admin/membership-plans/${id}`, {
      method: 'DELETE',
    }),
};
