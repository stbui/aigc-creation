/**
 * 数据备份的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`backups/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 备份是本模块自己的端点；保留期清理（`adminRetentionApi`）由 `retention/` 页属主，
 * 从其 `api.ts` 转入后转出，不复制第二份请求实现。
 */

import { downloadFile, request } from '../../../lib/api';
import type { AdminBackup, AdminBackupStats } from './types';

export { adminRetentionApi } from '../retention/api';

/**
 * 数据备份与保留期。
 *
 * 下载走 blob 而非普通 request()：响应是二进制，走 JSON 剥壳逻辑会损坏内容。
 */
export const adminBackupsApi = {
  list: () => request<AdminBackup[]>('/admin/backups'),

  stats: () => request<AdminBackupStats>('/admin/backups/stats'),

  detail: (id: string) => request<AdminBackup>(`/admin/backups/${id}`),

  /** 手动备份。重复点击由调用方的 busy 状态拦截；后端不承诺跨请求幂等。 */
  run: () => request<AdminBackup>('/admin/backups', { method: 'POST' }),

  /** 恢复验证 B-97: 只读打开备份文件做完整性检查, 不触碰生产库 */
  verify: (id: string) => request<AdminBackup>(`/admin/backups/${id}/verify`, { method: 'POST' }),

  /** 保留份数清理 */
  prune: (keepCount: number) =>
    request<{ removed: number; freedBytes: number }>('/admin/backups/prune', {
      method: 'POST',
      body: { keepCount },
    }),

  remove: (id: string) =>
    request<{ id: string; filename: string }>(`/admin/backups/${id}`, {
      method: 'DELETE',
    }),

  /** 下载备份。仅**已验证**的备份可下载 (B-97)。 */
  download: (id: string, filename: string) =>
    downloadFile(`/admin/backups/${id}/download`, filename),
};
