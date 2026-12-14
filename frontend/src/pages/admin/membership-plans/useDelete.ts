import { useDeleteTarget } from './hooks';
import { adminMembershipPlansApi } from './api';
import { deletionBlocker } from './utils';
import type { AdminMembershipPlan } from './types';
import type { WriteRun } from './useWriteLock';

/**
 * 删除会员套餐。只有无会员、无订单且非 `free` 的套餐可物理删除；承载历史
 * 权益的套餐只能下架。预检走 `deletionBlocker`。
 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<AdminMembershipPlan>(run, {
    guard: deletionBlocker,
    remove: (plan) => adminMembershipPlansApi.remove(plan.id),
    success: (plan) => `已删除会员套餐「${plan.name}」`,
    failure: '删除失败',
  });
}
