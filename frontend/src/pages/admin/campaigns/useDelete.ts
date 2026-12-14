import { useDeleteTarget } from './hooks';
import { marketingApi } from './api';
import type { AdminCampaign } from './types';
import type { WriteRun } from './useWriteLock';

/**
 * 删除活动。有订单或免费账单的活动不能物理删除，`guard` 在预检拦下并给出
 * 下一步；后端仍是最终防线。
 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<AdminCampaign>(run, {
    guard: (row) => {
      const usageCount = row.orderCount + (row.billingCount ?? 0);
      return usageCount > 0 ? `该活动已有 ${usageCount} 条关联记录，不能删除；请改为下线` : null;
    },
    remove: (row) => marketingApi.removeCampaign(row.id),
    success: (row) => `已删除活动「${row.name}」`,
    failure: '删除活动失败',
  });
}
