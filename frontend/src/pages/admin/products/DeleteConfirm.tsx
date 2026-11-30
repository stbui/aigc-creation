import { ConfirmDialog } from './components';
import type { AdminProduct } from './types';

interface DeleteConfirmProps {
  target: AdminProduct | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 删除商品确认。
 *
 * 只有从没卖出去过的 SKU 能到这一步（`deleteBlockedReason` 已在请求删除时拦下）。
 * 弹窗把不可恢复性、SKU 编码释放说清 —— 删除是物理移除，不是下架。
 */
export function DeleteConfirm({ target, saving, onCancel, onConfirm }: DeleteConfirmProps) {
  if (!target) return null;

  return (
    <ConfirmDialog
      open
      title={`删除商品「${target.name}」`}
      description={
        `SKU ${target.sku} 没有历史订单，删除不影响任何订单与积分。`
      }
      impact={[
        '商品将从后台与 C 端结算页移除，且不可恢复',
        `SKU「${target.sku}」随之释放，可用同一编码重新创建`,
      ]}
      danger
      confirmText="删除商品"
      loading={saving}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
