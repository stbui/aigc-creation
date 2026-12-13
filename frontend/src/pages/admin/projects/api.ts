/**
 * 项目分类管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`projects/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request, toQuery } from '../../../lib/api';
import type { AdminProjectListResult, BatchSummary, Project } from './types';

/** 项目名下的用户检索（新建项目要选 owner）由用户页属主，从其 `api.ts` 转入后转出。 */
export { adminUsersApi } from '../users/api';

export const adminProjectsApi = {
  list: (params: Record<string, string | number | undefined> = {}) =>
    request<AdminProjectListResult>(`/admin/projects${toQuery(params)}`),

  create: (payload: { name: string; ownerId: string }) =>
    request<Project>('/admin/projects', {
      method: 'POST',
      body: payload,
    }),

  update: (id: string, name: string) =>
    request<Project>(`/admin/projects/${id}`, {
      method: 'PATCH',
      body: { name },
    }),

  batchDelete: (ids: string[]) =>
    request<BatchSummary<unknown>>('/admin/projects/batch', {
      method: 'POST',
      body: { ids, action: 'delete' },
    }),

  remove: (id: string, moveAssetsTo?: string) =>
    request<{
      id: string;
      hard: boolean;
      deprecatedHard: true;
      deletedAt: string;
      movedAssets: number;
      retained: { assets: number; tasks: number };
    }>(
      `/admin/projects/${id}${moveAssetsTo ? `?moveAssetsTo=${encodeURIComponent(moveAssetsTo)}` : ''}`,
      { method: 'DELETE' },
    ),
};
