/**
 * 角色权限的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`roles/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 角色权限是本模块自己的端点，直接落到 `request`；概览与权限点全集
 * （`adminApi`）属于后台核心域，从 `src/lib/api` 转入后转出。
 */

import { request } from '../../../lib/api';
import type { AdminRoleItem } from './types';

export { adminApi } from '../../../lib/api';

export const adminRolesApi = {
  list: () => request<{ items: AdminRoleItem[] }>('/admin/roles'),

  updatePermissions: (roles: Array<{ code: string; permissions: string[] }>) =>
    request<{ roles: Array<{ code: string; permissions: string[] }> }>('/admin/roles', {
      method: 'PATCH',
      body: { roles },
    }),
};
