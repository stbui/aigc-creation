/**
 * 商品的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`products/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request, toQuery } from '../../../lib/api';
import type { AdminProduct, CreateProductPayload, UpdateProductPayload } from './types';

/**
 * 商品管理 (B-34~B-36)。
 *
 * 删除只对没有历史订单的 SKU 开放：退款与积分回收要回查该 SKU 的原价与发放积分，
 * 有订单的商品请下架。后端会再校验一次，前端按 orderCount 先行提示。
 */
export const adminProductsApi = {
  list: (status?: 'active' | 'offline') =>
    request<AdminProduct[]>(`/admin/products${toQuery({ status })}`),

  create: (payload: CreateProductPayload) =>
    request<AdminProduct>('/admin/products', { method: 'POST', body: payload }),

  /** sku 不可改, 故 payload 里没有该字段 */
  update: (id: string, payload: UpdateProductPayload) =>
    request<AdminProduct>(`/admin/products/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  setStatus: (id: string, status: 'active' | 'offline') =>
    request<{ id: string; status: string }>(`/admin/products/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  /** 有历史订单的商品会返回 409，需先改为下架 */
  remove: (id: string) =>
    request<{ id: string; sku: string }>(`/admin/products/${id}`, { method: 'DELETE' }),
};
