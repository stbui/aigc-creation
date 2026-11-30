import { ConfirmDialog } from './components';
import type { AdminCoupon } from './types';
import { TYPE_LABEL } from './constants';

interface DeleteConfirmProps {
  target: AdminCoupon | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 删除优惠券确认。
 *
 * 只有从没产生过订单的券能到这一步（`requestDelete` 已在预检拦下）。删除是
 * 物理移除，弹窗把不可恢复性与券码、面额说清。
 */
export function DeleteConfirm({ target, saving, onCancel, onConfirm }: DeleteConfirmProps) {
  if (!target) return null;

  return (
    <ConfirmDialog
      open
      title={`删除优惠券「${target.name}」`}
      description={
        target.status === 'on'
          ? '该券当前处于启用状态，删除后用户将无法再使用，且无法恢复。'
          : '删除后该券将从后台列表移除，且无法恢复。'
      }
      impact={[
        `券码：${target.code}`,
        `面额：${TYPE_LABEL[target.type] ?? target.type}`,
        '该券没有关联订单，删除不影响任何历史交易',
      ]}
      danger
      confirmText="删除优惠券"
      loading={saving}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
