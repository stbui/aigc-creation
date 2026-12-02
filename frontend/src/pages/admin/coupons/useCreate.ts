import { useCallback } from 'react';
import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { UpsertCouponPayload } from './types';

/**
 * 新建优惠券。
 *
 * 面额校验在 `couponFormSchema`、单位换算在 `toCouponPayload` 完成，本 hook 只负责落库。
 * 成功文案点明「已创建」而不带状态 —— 券的开关是独立的启停动作，新建后
 * 运营按需启用即可。
 */
export function useCreate(run: WriteRun) {
  const create = useCallback(
    (payload: UpsertCouponPayload) =>
      run(() => marketingApi.createCoupon(payload), {
        success: '优惠券已创建',
        failure: '创建失败',
      }),
    [run],
  );

  return { create };
}
