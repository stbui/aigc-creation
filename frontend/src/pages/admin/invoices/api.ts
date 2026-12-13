/**
 * 发票审核的接口入口 —— 目录内文件的唯一外部接口来源。
 *
 * 列表、开具、驳回、冲红与导出的实现在本文件；预览打开后端渲染的发票文档。
 */

import { downloadCsv, openHtmlDocument, request, toQuery } from '../../../lib/api';
import type { AdminInvoice, InvoiceStatus } from './types';

export const adminInvoicesApi = {
  list: (
    params: { status?: InvoiceStatus; keyword?: string; limit?: number; offset?: number } = {},
  ) => request<{ items: AdminInvoice[]; total: number }>(`/admin/invoices${toQuery(params)}`),

  issue: (id: string) => request<AdminInvoice>(`/admin/invoices/${id}/issue`, { method: 'POST' }),

  reject: (id: string, reason: string) =>
    request<AdminInvoice>(`/admin/invoices/${id}/reject`, { method: 'POST', body: { reason } }),

  /** 已开具发票的冲红登记；原因必填并保留在冲红记录中。 */
  redFlush: (id: string, reason: string) =>
    request<AdminInvoice>(`/admin/invoices/${id}/red-flush`, {
      method: 'POST',
      body: { reason },
    }),

  /** 导出当前筛选结果 (CSV, 上限 5000 行) */
  exportCsv: (params: { status?: InvoiceStatus; keyword?: string } = {}) =>
    downloadCsv(`/admin/invoices/export${toQuery(params)}`),

  preview: (id: string) => openHtmlDocument(`/admin/invoices/${id}/file`),
};
