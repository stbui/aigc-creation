import { useDeleteTarget } from './hooks';
import { marketingApi } from './api';
import { deleteBlockedReason } from './utils';
import type { AdminCoupon } from './types';
import type { WriteRun } from './useWriteLock';

/**
 * 删除优惠券。只有从没产生过订单的券能物理删除；承载历史订单的券只能停用。
 * 预检走 `deleteBlockedReason`，让运营不必点了删除才发现白点。
 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<AdminCoupon>(run, {
    guard: deleteBlockedReason,
    remove: (coupon) => marketingApi.removeCoupon(coupon.id),
    success: (coupon) => `已删除优惠券「${coupon.name}」`,
    failure: '删除失败',
  });
}
