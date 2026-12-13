/**
 * 能力管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`capabilities/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 能力上下线是本模块自己的端点，直接落到 `request`；能力模型的候选与绑定
 * （`adminCapabilityModelsApi`）属于渠道域的接口，从 `src/lib/api` 转入后转出，
 * 不复写第二份实现。
 */

import { request } from '../../../lib/api';
import type { AdminCapabilityControl } from './types';

export { adminCapabilityModelsApi } from '../../../lib/api';

/**
 * 能力上下线（后台「能力与模型」）。
 *
 * 后端要求下架时 reason 非空。页面统一生成一句对 C 端可读的下线提示并随请求
 * 下发，不再让运营手填。
 */
export const adminCapabilitiesApi = {
  list: () => request<AdminCapabilityControl[]>('/admin/capabilities'),

  set: (capabilityId: string, enabled: boolean, reason?: string) =>
    request<{ capabilityId: string; enabled: boolean; reason: string | null }>(
      `/admin/capabilities/${encodeURIComponent(capabilityId)}`,
      { method: 'PUT', body: { enabled, reason } },
    ),
};
