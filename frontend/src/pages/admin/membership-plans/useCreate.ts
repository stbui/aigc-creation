import { useCallback } from 'react';
import { adminMembershipPlansApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { CreateAdminMembershipPlanPayload } from './types';

/**
 * 新建会员套餐。
 *
 * 创建出来一定是下架态（payload 由 `buildPlanPayload` 钉死 `status: 'offline'`），
 * 所以成功文案要把「还需手动上架」说出来 —— 否则运营以为建完就生效，
 * 回头发现 C 端价目表没有这项。
 *
 * 互斥锁由页面持有的 `useWriteLock` 注入：四条写路径共用一把，
 * 各持一把的话「删除请求在飞时点上架」仍会并发提交。
 */
export function useCreate(run: WriteRun) {
  const create = useCallback(
    (payload: CreateAdminMembershipPlanPayload) =>
      run(() => adminMembershipPlansApi.create(payload), {
        success: '会员套餐已创建，当前为下架状态，确认后请手动上架',
        failure: '创建失败',
      }),
    [run],
  );

  return { create };
}
