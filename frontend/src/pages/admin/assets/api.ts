/**
 * 素材管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`assets/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 素材是本页自己的域，端点在这里直接落到 `request`；用户检索（`adminUsersApi`）
 * 由用户页属主，从其 `api.ts` 转入；缩略图地址是纯 URL 工具，仍从 `src/lib/api` 转入。
 */

import { request, toQuery } from '../../../lib/api';
import type { AdminAssetListResult, AdminAssetStats, AssetStatus, BatchSummary } from './types';

export { adminUsersApi } from '../users/api';
export { assetThumbSrc, assetThumbUrl, toAbsoluteUrl } from '../../../lib/api';

/** 素材与项目管理 (B-21~B-27) */
export const adminAssetsApi = {
  list: (params: Record<string, string | number | undefined> = {}) =>
    request<AdminAssetListResult>(`/admin/assets${toQuery(params)}`),

  stats: () => request<AdminAssetStats>('/admin/assets/stats'),

  impact: (id: string) =>
    request<{ sizeBytes: number; tasks: number; storageBackend: string }>(
      `/admin/assets/${id}/impact`,
    ),

  /** 下架/恢复。文件与记录都保留, 误操作可恢复 */
  setStatus: (id: string, status: AssetStatus) =>
    request<{ id: string; status: AssetStatus }>(`/admin/assets/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  /** 批量下架。文件与记录都保留, 误操作可恢复。 */
  batchStatus: (ids: string[], status: AssetStatus) =>
    request<{ count: number; status: AssetStatus }>('/admin/assets/batch-status', {
      method: 'POST',
      body: { ids, status },
    }),

  remove: (id: string) =>
    request<{ id: string; removedTasks: number }>(`/admin/assets/${id}`, {
      method: 'DELETE',
    }),

  /** 批量下架 / 恢复 / 删除。删除不可逆，权限单独校验 (asset.delete) */
  batch: (ids: string[], action: 'hide' | 'show' | 'delete') =>
    request<BatchSummary<unknown>>('/admin/assets/batch', {
      method: 'POST',
      body: { ids, action },
    }),
};
