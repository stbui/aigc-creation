/**
 * 提示词库的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`prompts/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 提示词是本模块自己的端点，直接落到 `request`；配图用的素材接口
 * （`adminAssetsApi`）由素材页属主，从其 `api.ts` 转入；缩略图地址是纯 URL
 * 工具，仍从 `src/lib/api` 转入。
 */

import { request, toQuery } from '../../../lib/api';
import type {
  AdminPrompt,
  AdminPromptListResult,
  CreatePromptPayload,
  PromptUploadedImage,
  UpdatePromptPayload,
} from './types';

export { adminAssetsApi } from '../assets/api';
export { assetThumbUrl, toAbsoluteUrl } from '../../../lib/api';

/**
 * 提示词库（/admin/prompts）。
 *
 * 列表是服务端分页；`categories` 随列表一起下发，供筛选下拉使用。删除为物理
 * 删除，C 端暂未接入，因此没有引用保护。
 */
export const adminPromptsApi = {
  list: (
    params: {
      page?: number;
      pageSize?: number;
      keyword?: string;
      category?: string;
      modality?: string;
      enabled?: boolean;
      sort?: string;
    } = {},
  ) => request<AdminPromptListResult>(`/admin/prompts${toQuery(params)}`),

  detail: (id: string) => request<AdminPrompt>(`/admin/prompts/${id}`),

  create: (payload: CreatePromptPayload) =>
    request<AdminPrompt>('/admin/prompts', { method: 'POST', body: payload }),

  update: (id: string, payload: UpdatePromptPayload) =>
    request<AdminPrompt>(`/admin/prompts/${id}`, { method: 'PATCH', body: payload }),

  remove: (id: string) =>
    request<{ id: string; title: string }>(`/admin/prompts/${id}`, { method: 'DELETE' }),

  /** 批量上传配图，字段名 `files`，最多 9 张。返回稳定引用与预览地址。 */
  uploadImages: (files: File[]) => {
    const body = new FormData();
    for (const file of files) body.append('files', file);
    return request<{ items: PromptUploadedImage[] }>('/admin/prompts/upload', {
      method: 'POST',
      body,
    });
  },
};
