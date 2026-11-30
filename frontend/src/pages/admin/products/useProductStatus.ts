import { useCallback } from 'react';
import { adminProductsApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminProduct } from './types';

/**
 * 上下架（状态机动作，不是字段编辑，故不套 `useUpdate` 名）。
 *
 * 下架只切断 C 端可购买，**历史订单不受影响** —— 已下单的照常结算与退款。
 * 成功文案把这条口径带上，运营才知道下架不是「撤掉一单已买的东西」。
 *
 * 有历史订单的 SKU 仍可下架、只是不能删；卡片与按钮侧已处理，这里不重复判断。
 */
export function useProductStatus(run: WriteRun) {
  const toggle = useCallback(
    (row: AdminProduct) => {
      const next = row.status === 'active' ? 'offline' : 'active';
      return run(() => adminProductsApi.setStatus(row.id, next), {
        success: next === 'active' ? '已上架' : '已下架',
        failure: '操作失败',
      });
    },
    [run],
  );

  return { toggle };
}
