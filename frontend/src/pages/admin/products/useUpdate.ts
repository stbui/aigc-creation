import { useCallback } from 'react';
import { adminProductsApi } from './api';
import type { UpdateProductPayload } from './types';
import type { WriteRun } from './useWriteLock';

/**
 * 更新商品。
 *
 * 改价与改权益只影响**之后的订单**：历史订单按下单时的快照结算。所以成功文案
 * 必须把这条口径带上，运营才不会以为改价会回溯到已付费用户。
 * SKU 不在 payload 里（创建后不可改），表单侧也已禁用该输入。
 */
export function useUpdate(run: WriteRun) {
  const update = useCallback(
    (id: string, payload: UpdateProductPayload) =>
      run(() => adminProductsApi.update(id, payload), {
        success: '商品已更新，新价格对后续下单生效',
        failure: '保存失败',
      }),
    [run],
  );

  return { update };
}
