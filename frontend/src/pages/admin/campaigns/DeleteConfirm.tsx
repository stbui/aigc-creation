import { ConfirmDialog } from './components';
import { TYPE_LABEL } from './constants';
import type { AdminCampaign } from './types';

interface DeleteConfirmProps {
  target: AdminCampaign | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 删除活动确认。
 *
 * 只有从没产生过订单 / 免费账单的活动能到这一步（`requestDelete` 已在预检拦下）。
 * 删除是物理移除，弹窗把不可恢复性与活动类型说清。
 */
export function DeleteConfirm({ target, saving, onCancel, onConfirm }: DeleteConfirmProps) {
  if (!target) return null;

  return (
    <ConfirmDialog
      open
      title={`删除活动「${target.name}」`}
      description={
        target.status === 'active'
          ? '该活动当前处于上线状态，删除后将立即停止投放，且无法恢复。'
          : '删除后活动将从后台列表移除，且无法恢复。'
      }
      impact={[
        `活动类型：${TYPE_LABEL[target.type] ?? target.type}`,
        '该活动没有关联订单或限时免费账单，删除不影响任何历史交易',
      ]}
      danger
      confirmText="删除活动"
      loading={saving}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
