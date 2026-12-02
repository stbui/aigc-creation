import { useCallback, useState } from 'react';
import { adminMembershipPlansApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminMembershipPlan } from './types';

/**
 * 上下架（状态机动作，不是字段编辑，故不套 `useUpdate` 名）。
 *
 * 下架只切断 C 端展示，**存量会员不受影响** —— 已付周期的权益按
 * `Membership.perksSnapshot` 执行。成功文案把这条口径带上，运营才知道
 * 下架不是「停掉一批人的权益」。
 *
 * `free` 套餐由系统内置，卡片侧不给上架 / 下架入口，这里不再重复判断。
 * 待确认目标与删除同理，由本 hook 持有。
 */
export function usePlanStatus(run: WriteRun) {
  const [target, setTarget] = useState<AdminMembershipPlan | null>(null);

  const requestToggle = useCallback((plan: AdminMembershipPlan) => setTarget(plan), []);

  const toggle = useCallback(
    () =>
      target
        ? run(
            () =>
              adminMembershipPlansApi.setStatus(
                target.id,
                target.status === 'active' ? 'offline' : 'active',
              ),
            {
              success:
                target.status === 'active' ? '套餐已下架，存量会员不受影响' : '套餐已上架',
              failure: '操作失败',
              then: () => setTarget(null),
            },
          )
        : Promise.resolve(false),
    [run, target],
  );

  return { target, requestToggle, toggle, cancel: () => setTarget(null) };
}
