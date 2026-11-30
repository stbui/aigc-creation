import { useCallback } from 'react';
import { adminMembershipPlansApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminMembershipPlanPayload } from './types';

/**
 * 更新会员套餐。
 *
 * 改价与改权益只影响**之后的订单**：存量会员的权益已按 `perksSnapshot` 快照到
 * 订阅上，所以成功文案必须把这条口径说明白 —— 否则运营会以为改价会立刻作用到
 * 已付费用户身上。编码不在 payload 里（创建后不可改，表单侧也已禁用）。
 */
export function useUpdate(run: WriteRun) {
  const update = useCallback(
    (id: string, payload: AdminMembershipPlanPayload) =>
      run(() => adminMembershipPlansApi.update(id, payload), {
        success: '会员套餐已更新，新价格只影响之后的订单',
        failure: '保存失败',
      }),
    [run],
  );

  return { update };
}
