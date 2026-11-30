import { ConfirmDialog } from './components';

interface DeleteConfirmProps {
  target: { name: string; userCount: number } | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 删除分组确认。
 *
 * 删除为软删除；会员套餐若仍映射到该编码，需要先改套餐。弹窗把当前有效会员
 * 数与「引用该编码的会员套餐会失去对应分组配置」说清。
 */
export function DeleteConfirm({ target, saving, onCancel, onConfirm }: DeleteConfirmProps) {
  if (!target) return null;

  return (
    <ConfirmDialog
      open
      title={`删除分组「${target.name}」？`}
      description="删除为软删除；会员套餐若仍映射到该编码，需要先改套餐。"
      impact={[
        `该分组当前有 ${target.userCount} 名有效会员`,
        '引用该编码的会员套餐会失去对应分组配置',
      ]}
      danger
      loading={saving}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
