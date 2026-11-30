import { useCallback } from 'react';
import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { UpsertCouponPayload } from './types';

/**
 * 更新优惠券。
 *
 * 券码不在 payload 里（创建后不可改，编辑时留空 = 不改）。面额单位随类型而变
 * （折扣是万分比、其余是分），换算在 `buildCouponPayload` 完成。
 */
export function useUpdate(run: WriteRun) {
  const update = useCallback(
    (id: string, payload: UpsertCouponPayload) =>
      run(() => marketingApi.updateCoupon(id, payload), {
        success: '已保存',
        failure: '保存失败',
      }),
    [run],
  );

  return { update };
}
