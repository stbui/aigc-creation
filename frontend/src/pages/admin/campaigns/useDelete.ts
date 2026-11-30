import { useState } from 'react';
import { marketingApi } from './api';
import { useToast } from './hooks';
import type { WriteRun } from './useWriteLock';
import type { AdminCampaign } from './types';

/**
 * 删除活动的目标持有（领域动作，不是积分记录的 CRUD）。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，页面层不该把「设目标 /
 * 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。有订单或免费账单
 * 的活动不能物理删除，`requestDelete` 在预检拦下并给出下一步，不让运营点进
 * 注定失败的确认框。后端仍是最终防线。
 */
export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<AdminCampaign | null>(null);

  const requestDelete = (row: AdminCampaign) => {
    const usageCount = row.orderCount + (row.billingCount ?? 0);
    if (usageCount > 0) {
      // 有关联记录不能物理删除：先给出下一步，不让运营点进注定失败的确认框
      toast.error(`该活动已有 ${usageCount} 条关联记录，不能删除；请改为下线`);
      return;
    }
    setTarget(row);
  };

  const remove = () =>
    target
      ? run(() => marketingApi.removeCampaign(target.id), {
          success: `已删除活动「${target.name}」`,
          failure: '删除活动失败',
          then: () => setTarget(null),
        })
      : Promise.resolve(false);

  const cancel = () => setTarget(null);

  return { target, requestDelete, remove, cancel };
}
