/**
 * 支付配置的接口入口 —— 目录内文件的唯一外部接口来源。
 *
 * 约定：`payments/` 下的文件不引用 `src/lib/api`，取数一律经由本文件 ——
 * 页面与各标签用到的接口对象集中可见，替换实现或加埋点只改一处。
 *
 * 类型契约经 `./types` 取（它从 `src/types/payment` 统一转出）；运行期常量
 * `RECONCILIATION_RESULT_LABELS` 按约定在 `./constants`。
 *
 * 渠道配置、对账与异常补偿是本页自己的域，直接落到 `request`。商品与订单接口
 * 不在这里：充值商品统一由「商品管理」（`/admin/products`）维护，订单列表与
 * 渠道查单/关单统一在「订单管理」（`/admin/orders`）。
 */

import { downloadCsv, request, toQuery } from '../../../lib/api';
import type {
  AdminPageResult,
  AdminPaymentException,
  AdminPaymentProviderView,
  AdminPaymentSettings,
  AdminReconciliationItem,
  AdminReconciliationRun,
  PaymentCurrency,
  PaymentProviderConfigUpdate,
  PaymentProviderId,
  PaymentProviderInstanceCreate,
  PaymentSource,
} from './types';

/** 支付渠道与站点设置 */
export const adminPaymentProvidersApi = {
  list: () =>
    request<{
      items: AdminPaymentProviderView[];
      total: number;
      page: number;
      pageSize: number;
    }>('/admin/payments/providers'),

  /** 新建实例；instanceId 由服务端生成，默认停用。 */
  createInstance: (providerId: string, body: PaymentProviderInstanceCreate = {}) =>
    request<{ instance: AdminPaymentProviderView['instances'][number] }>(
      `/admin/payments/providers/${providerId}/instances`,
      { method: 'POST', body },
    ),

  /** 保存指定实例；历史订单继续绑定旧 configId。 */
  saveInstance: (providerId: string, instanceId: string, body: PaymentProviderConfigUpdate) =>
    request<{ provider: AdminPaymentProviderView; unchanged: boolean }>(
      `/admin/payments/providers/${providerId}/instances/${instanceId}/config`,
      { method: 'PUT', body },
    ),

  /** 拖拽排序；必须提交当前渠道全部实例 id。 */
  reorderInstances: (providerId: string, instanceIds: string[]) =>
    request<AdminPaymentProviderView>(`/admin/payments/providers/${providerId}/instances/order`, {
      method: 'PATCH',
      body: { instanceIds },
    }),

  settings: () => request<AdminPaymentSettings>('/admin/payments/settings'),

  saveSettings: (body: {
    defaultCurrency: PaymentCurrency;
    alipaySource: PaymentSource;
    wechatSource: PaymentSource;
  }) =>
    request<AdminPaymentSettings>('/admin/payments/settings', {
      method: 'PUT',
      body,
    }),
};

/** 支付对账 */
export const adminPaymentReconciliationApi = {
  /** 运行列表 */
  list: (
    params: {
      providerId?: string;
      providerInstanceId?: string;
      status?: string;
      from?: string;
      to?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) =>
    request<AdminPageResult<AdminReconciliationRun>>(
      `/admin/payments/reconciliations${toQuery(params)}`,
    ),

  /** 差异明细 */
  items: (runId: string, params: { result?: string; page?: number; pageSize?: number } = {}) =>
    request<AdminPageResult<AdminReconciliationItem>>(
      `/admin/payments/reconciliations/${runId}/items${toQuery(params)}`,
    ),

  /** 手动执行对账（渠道账单下载失败时的重跑入口） */
  run: (body: { providerId: PaymentProviderId; providerInstanceId: string; billDate: string }) =>
    request<{ run: AdminReconciliationRun; reused: boolean }>('/admin/payments/reconciliations', {
      method: 'POST',
      body,
    }),

  /** CSV 兜底导入（渠道不支持账单下载时用） */
  importCsv: (
    file: File,
    body: { providerId: PaymentProviderId; providerInstanceId: string; billDate: string },
  ) => {
    const form = new FormData();
    form.append('file', file);
    form.append('providerId', body.providerId);
    form.append('providerInstanceId', body.providerInstanceId);
    form.append('billDate', body.billDate);
    return request<{ run: AdminReconciliationRun }>('/admin/payments/reconciliations/import', {
      method: 'POST',
      body: form,
    });
  },

  exportCsv: (
    params: {
      providerId?: string;
      providerInstanceId?: string;
      status?: string;
      from?: string;
      to?: string;
    } = {},
  ) => downloadCsv(`/admin/payments/reconciliations/export.csv${toQuery(params)}`),

  exportItemsCsv: (runId: string, params: { result?: string } = {}) =>
    downloadCsv(`/admin/payments/reconciliations/${runId}/items/export.csv${toQuery(params)}`),
};

/** 支付异常补偿工作台 */
export const adminPaymentExceptionsApi = {
  list: (
    params: {
      status?: string;
      providerId?: string;
      priority?: string;
      overdue?: boolean;
      page?: number;
      pageSize?: number;
    } = {},
  ) =>
    request<AdminPageResult<AdminPaymentException>>(`/admin/payments/exceptions${toQuery(params)}`),

  detail: (id: string) => request<AdminPaymentException>(`/admin/payments/exceptions/${id}`),

  claim: (id: string) =>
    request<AdminPaymentException>(`/admin/payments/exceptions/${id}/claim`, { method: 'POST' }),

  retryRefund: (id: string) =>
    request<{ case: AdminPaymentException; outcome: string }>(
      `/admin/payments/exceptions/${id}/retry-refund`,
      { method: 'POST' },
    ),

  confirmRefund: (
    id: string,
    payload: { outcome: 'succeeded' | 'failed'; providerRefundId?: string; reason: string },
  ) =>
    request<AdminPaymentException>(`/admin/payments/exceptions/${id}/confirm-refund`, {
      method: 'POST',
      body: payload,
    }),

  close: (id: string, resolution: string) =>
    request<AdminPaymentException>(`/admin/payments/exceptions/${id}/close`, {
      method: 'POST',
      body: { resolution },
    }),
};
