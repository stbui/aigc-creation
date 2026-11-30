import { useCallback } from 'react';
import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminCoupon } from './types';

/**
 * 启停（状态机动作，不是字段编辑，故不套 `useUpdate` 名）。
 *
 * 停用不影响已核销订单 —— 已用掉的券不会回滚，只是不再允许新核销。
 * 启停可随时再切回，按产品要求直接执行，不再弹窗确认。
 */
export function useCouponStatus(run: WriteRun) {
  const toggle = useCallback(
    (row: AdminCoupon) =>
      run(() => marketingApi.toggleCoupon(row.id), {
        success: row.status === 'on' ? '已停用' : '已启用',
        failure: '操作失败',
      }),
    [run],
  );

  return { toggle };
}
