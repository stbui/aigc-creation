/**
 * 保留期清理管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`retention/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 * 清理入口统一走这里 —— 备份页的「立即清理」也从 `src/lib/api` 转出同一实现。
 */

import { request, toQuery } from '../../../lib/api';
import type { AdminCleanupLog, AdminRetentionTarget } from './types';

/** 保留期清理 (B-96)。所有清理入口统一走这里。 */
export const adminRetentionApi = {
  targets: () => request<AdminRetentionTarget[]>('/admin/retention/targets'),

  preview: (target: string, retentionDays: number) =>
    request<AdminRetentionTarget>(`/admin/retention/preview${toQuery({ target, retentionDays })}`),

  logs: (pageSize = 50) => request<AdminCleanupLog[]>(`/admin/retention/logs?pageSize=${pageSize}`),

  cleanup: (target: string, retentionDays: number) =>
    request<{ target: string; deleted: number; cutoff: string }>('/admin/retention/cleanup', {
      method: 'POST',
      body: { target, retentionDays },
    }),
};
