/**
 * 写真模板后台管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`templates/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { formDataWithFile, request } from '../../../lib/api';
import type {
  AdminTemplateCatalog,
  AdminTemplateCategory,
  AdminTemplateGroup,
  AdminTemplateItem,
} from './types';

/**
 * 写真模板目录（/admin/templates）。
 *
 * 三级结构：一级分类（来源文章/主题）→ 二级分类（风格/场景）→ 模板（图 + 提示词 +
 * 标签）。图片上传只返回稳定引用与预览地址，条目保存时再把引用写入 `imageUrl`。
 */
export const adminTemplateCatalogApi = {
  catalog: () => request<AdminTemplateCatalog>('/admin/templates/catalog'),

  createCategory: (payload: {
    slug: string;
    name: string;
    sourceUrl?: string;
    description?: string;
    sortOrder?: number;
    enabled?: boolean;
  }) =>
    request<AdminTemplateCategory>('/admin/templates/categories', {
      method: 'POST',
      body: payload,
    }),

  updateCategory: (
    id: string,
    payload: Partial<{
      slug: string;
      name: string;
      sourceUrl: string;
      description: string;
      sortOrder: number;
      enabled: boolean;
    }>,
  ) =>
    request<AdminTemplateCategory>(`/admin/templates/categories/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  removeCategory: (id: string) =>
    request<{ id: string; name: string; removedGroups: number; removedItems: number }>(
      `/admin/templates/categories/${id}`,
      { method: 'DELETE' },
    ),

  createGroup: (payload: {
    categoryId: string;
    slug: string;
    name: string;
    sortOrder?: number;
    enabled?: boolean;
  }) => request<AdminTemplateGroup>('/admin/templates/groups', { method: 'POST', body: payload }),

  updateGroup: (
    id: string,
    payload: Partial<{ slug: string; name: string; sortOrder: number; enabled: boolean }>,
  ) =>
    request<AdminTemplateGroup>(`/admin/templates/groups/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  removeGroup: (id: string) =>
    request<{ id: string; name: string; removedItems: number }>(`/admin/templates/groups/${id}`, {
      method: 'DELETE',
    }),

  createItem: (payload: {
    groupId: string;
    name: string;
    prompt: string;
    imageUrl: string;
    tags?: string[];
    sortOrder?: number;
    enabled?: boolean;
  }) => request<AdminTemplateItem>('/admin/templates/items', { method: 'POST', body: payload }),

  updateItem: (
    id: string,
    payload: Partial<{
      name: string;
      prompt: string;
      imageUrl: string;
      tags: string[];
      sortOrder: number;
      enabled: boolean;
    }>,
  ) =>
    request<AdminTemplateItem>(`/admin/templates/items/${id}`, { method: 'PATCH', body: payload }),

  removeItem: (id: string) =>
    request<{ id: string; name: string }>(`/admin/templates/items/${id}`, { method: 'DELETE' }),

  uploadImage: (file: File) =>
    request<{
      imageUrl: string;
      previewUrl: string;
      width: number;
      height: number;
      sizeBytes: number;
    }>('/admin/templates/upload', { method: 'POST', body: formDataWithFile('file', file) }),
};
