import { useDeleteTarget } from './hooks';
import { adminProductsApi } from './api';
import { deleteBlockedReason } from './utils';
import type { AdminProduct } from './types';
import type { WriteRun } from './useWriteLock';

/**
 * 删除商品。只有从没卖出去过的 SKU 能物理删除 —— 已产生订单的商品要保留
 * 记录供退款 / 积分回收回查；预检走 `deleteBlockedReason`。
 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<AdminProduct>(run, {
    guard: deleteBlockedReason,
    remove: (product) => adminProductsApi.remove(product.id),
    success: (product) => `已删除商品「${product.name}」`,
    failure: '删除失败',
  });
}
