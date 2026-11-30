import { useCallback } from 'react';
import { adminProductsApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { CreateProductPayload } from './types';

/**
 * 新建商品。
 *
 * 创建出来一定是下架态（payload 由 `buildProductPayload` 钉死 `status: 'offline'`），
 * 所以成功文案要把「还需手动上架」说清楚 —— 否则运营以为建完即售，
 * 回头发现 C 端结算页没有这项。
 */
export function useCreate(run: WriteRun) {
  const create = useCallback(
    (payload: CreateProductPayload) =>
      run(() => adminProductsApi.create(payload), {
        success: '商品已创建，当前为下架状态，确认后请手动上架',
        failure: '创建失败',
      }),
    [run],
  );

  return { create };
}
