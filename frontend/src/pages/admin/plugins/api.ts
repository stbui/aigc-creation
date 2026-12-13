/**
 * 插件管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`plugins/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request } from '../../../lib/api';
import type {
  PluginListResult,
  PluginVerifyResultView,
  PluginView,
  ProviderCatalogView,
  ProviderVerifyResult,
} from './types';

/** 内置插件：启停立即重注册协议；校验只查契约不发上游请求 */
export const adminPluginsApi = {
  list: () => request<PluginListResult>('/admin/plugins'),

  get: (id: string) => request<PluginView>(`/admin/plugins/${id}`),

  setEnabled: (id: string, enabled: boolean) =>
    request<PluginView>(`/admin/plugins/${id}`, {
      method: 'PATCH',
      body: { enabled },
    }),

  /** 契约校验只返回校验结果（不返回插件视图），页面据此提示通过/失败 */
  verify: (id: string) =>
    request<PluginVerifyResultView>(`/admin/plugins/${id}/verify`, {
      method: 'POST',
    }),

  /**
   * 上传安装插件包（zip）。
   *
   * 走 multipart 而不是 base64 JSON：插件包上限 48MB，base64 会再多三分之一，
   * 且需求本来就是一个文件选择框。
   */
  install: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<PluginView>('/admin/plugins/install', {
      method: 'POST',
      body: form,
    });
  },

  uninstall: (id: string) =>
    request<{ id: string; removed: boolean }>(`/admin/plugins/${id}`, {
      method: 'DELETE',
    }),
};

/** 服务商目录：远端清单 + 一键安装对应厂商插件 */
export const adminProviderCatalogApi = {
  list: () => request<ProviderCatalogView>('/admin/provider-catalog'),

  refresh: () =>
    request<ProviderCatalogView>('/admin/provider-catalog/refresh', {
      method: 'POST',
    }),

  verify: (id: string) =>
    request<ProviderVerifyResult>(`/admin/provider-catalog/${id}/verify`, {
      method: 'POST',
    }),

  install: (id: string) =>
    request<PluginView>(`/admin/provider-catalog/${id}/install`, {
      method: 'POST',
      body: {},
    }),
};
