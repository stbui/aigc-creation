/**
 * 存储配置的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`storage/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request } from '../../../lib/api';
import type {
  AdminStorageProbeResult,
  AdminStorageSaveConfigResult,
  AdminStorageStatus,
  StorageBackendId,
} from './types';

/** 素材统计（存储页顶部的占用概览）由素材页属主，从其 `api.ts` 转入后转出。 */
export { adminAssetsApi } from '../assets/api';

/** 存储后端管理 (B-62/B-63)。2026-11 起凭据支持页面编辑（加密落库） */
export const adminStorageApi = {
  status: () => request<AdminStorageStatus>('/admin/storage/status'),

  /** 保存后端配置，即时生效；密钥留空表示沿用旧值（local 只保存公开访问地址） */
  saveConfig: (backend: StorageBackendId, values: Record<string, string>) =>
    request<AdminStorageSaveConfigResult>(`/admin/storage/config/${backend}`, {
      method: 'PUT',
      body: { values },
    }),

  /**
   * 连通性测试。传 values = 用页面草稿测（不落库、不切换默认后端）；不传则探测
   * 已保存的 provider。两者都会真实读写 1 字节探针。
   */
  probe: (backend?: string, values?: Record<string, string>) =>
    request<AdminStorageProbeResult>(
      `/admin/storage/probe${backend ? `?backend=${backend}` : ''}`,
      {
        method: 'POST',
        ...(values ? { body: { values } } : {}),
      },
    ),

  setActive: (backend: StorageBackendId) =>
    request<{ active: StorageBackendId; note: string }>(
      `/admin/storage/active?backend=${backend}`,
      {
        method: 'POST',
      },
    ),
};
