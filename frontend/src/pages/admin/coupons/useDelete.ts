import { useCallback, useState } from 'react';
import { marketingApi } from './api';
import { useToast } from './hooks';
import type { WriteRun } from './useWriteLock';
import type { AdminCoupon } from './types';
import { deleteBlockedReason } from './utils';

/**
 * 删除优惠券。
 *
 * 只有从没产生过订单的券能物理删除；承载历史订单的券只能停用。预检在
 * `deleteBlockedReason` 里做纯函数判断，本 hook 负责把拦截原因说成可执行的
 * 话术（「请改为停用」）并把通过的记成待确认目标 —— 后端仍会再校验一次，
 * 这层只是让运营不必点了删除才发现白点。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，放到页面层就要把
 * 「设目标 / 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。
 */
export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<AdminCoupon | null>(null);

  /** 通过预检才记为目标；不通过时给原因，页面不进确认弹窗。 */
  const requestDelete = useCallback(
    (row: AdminCoupon) => {
      const blocked = deleteBlockedReason(row);
      if (blocked) {
        toast.error(blocked);
        return;
      }
      setTarget(row);
    },
    [toast],
  );

  const remove = useCallback(
    () =>
      target
        ? run(() => marketingApi.removeCoupon(target.id), {
            success: `已删除优惠券「${target.name}」`,
            failure: '删除失败',
            then: () => setTarget(null),
          })
        : Promise.resolve(false),
    [run, target],
  );

  return { target, requestDelete, remove, cancel: () => setTarget(null) };
}
