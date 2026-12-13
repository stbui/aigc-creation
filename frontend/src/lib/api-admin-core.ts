import type {
  AdminAlertsResult,
  AdminCapabilityControl,
  AdminMe,
  AdminOverview,
  AdminPermissionCatalog,
  AdminWorkbench,
} from '../types/api';
import { request } from './api-core';

/**
 * 后台核心接口：身份与权限、概览、告警、工作台、能力上下线。
 *
 * 从 `api.ts` 拆出；其余后台域见 `api-admin-system` / `api-admin-commerce` /
 * `api-admin-channels` / `api-admin-observability`。
 */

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

/**
 * 后台管理端接口。
 *
 * 权限判定完全在后端 (AdminGuard + PermissionGuard), 前端持有的权限清单
 * 只用于隐藏无权操作的按钮 —— 不作为安全边界。
 */
export const adminApi = {
  /** 当前后台用户与权限清单。前端刷新后即反映后端的实时变更 */
  me: () => request<AdminMe>('/admin/me'),

  /** 权限点全集与内置角色默认配置 */
  permissions: () => request<AdminPermissionCatalog>('/admin/permissions'),

  /** 平台概览。days 建议只用 7 / 30 / 90, 其它值后端回落到 7 */
  overview: (days: number) => request<AdminOverview>(`/admin/overview?days=${days}`),

  /** 顶栏告警。后端按当前角色权限过滤来源 */
  alerts: () => request<AdminAlertsResult>('/admin/alerts'),

  /**
   * 角色工作台待办。
   *
   * `view` 只允许管理员预览运营/财务首屏；权限过滤始终先执行，视图不放大范围。
   */
  workbench: (view?: 'admin' | 'operator' | 'finance') =>
    request<AdminWorkbench>(`/admin/workbench${view ? `?view=${view}` : ''}`),
};
