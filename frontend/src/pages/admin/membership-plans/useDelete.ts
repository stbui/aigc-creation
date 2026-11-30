import { useCallback, useState } from 'react';
import { adminMembershipPlansApi } from './api';
import { useToast } from './hooks';
import type { WriteRun } from './useWriteLock';
import type { AdminMembershipPlan } from './types';
import { deletionBlocker } from './utils';

/**
 * 删除会员套餐。
 *
 * 只有无会员、无订单且非 `free` 的套餐可物理删除；承载历史权益的套餐只能下架。
 * 预检在 `deletionBlocker` 里做纯函数判断，本 hook 负责把拦截原因说成可执行的
 * 话术（「请改为下架」）并把通过的记成待确认目标 —— 后端仍有最终校验，
 * 这层只是让运营不必点了删除才发现白点。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，放到页面层就要把
 * 「设目标 / 清目标」拆给调用方穿参数，确认弹窗与写操作反而能对不上。
 */
export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<AdminMembershipPlan | null>(null);

  /** 通过预检才记为目标；不通过时给原因，页面不进确认弹窗。 */
  const requestDelete = useCallback(
    (plan: AdminMembershipPlan) => {
      const blocker = deletionBlocker(plan);
      if (blocker) {
        toast.error(blocker);
        return;
      }
      setTarget(plan);
    },
    [toast],
  );

  const remove = useCallback(
    () =>
      target
        ? run(() => adminMembershipPlansApi.remove(target.id), {
            success: `已删除会员套餐「${target.name}」`,
            failure: '删除失败',
            then: () => setTarget(null),
          })
        : Promise.resolve(false),
    [run, target],
  );

  return { target, requestDelete, remove, cancel: () => setTarget(null) };
}
