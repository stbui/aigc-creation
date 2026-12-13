/**
 * 用户分组的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`user-groups/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 用户分组是本页自己的域；渠道排序（`adminChannelsApi`）由渠道页属主，从其
 * `api.ts` 转入后转出。
 */

import { request } from '../../../lib/api';
import type { UserGroupView } from './types';

export { adminChannelsApi } from '../channels/api';

/** 用户分组：倍率、渠道可见范围与按模型的价格覆盖 */
export const adminUserGroupsApi = {
  list: () => request<UserGroupView[]>('/admin/user-groups'),

  get: (id: string) => request<UserGroupView>(`/admin/user-groups/${id}`),

  create: (body: Record<string, unknown>) =>
    request<UserGroupView>('/admin/user-groups', { method: 'POST', body }),

  update: (id: string, body: Record<string, unknown>) =>
    request<UserGroupView>(`/admin/user-groups/${id}`, {
      method: 'PATCH',
      body,
    }),

  remove: (id: string) =>
    request<{ ok: boolean }>(`/admin/user-groups/${id}`, { method: 'DELETE' }),
};
