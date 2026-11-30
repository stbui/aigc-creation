import { ConfirmDialog } from './components';
import { promptHeading } from './utils';
import type { AdminPrompt } from './types';

interface DeleteConfirmProps {
  target: AdminPrompt | null;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 删除提示词确认。
 *
 * 删除为物理删除，没有引用保护。弹窗把不可恢复性与「正在编辑的其他会话将无法
 * 再保存」说清。
 */
export function DeleteConfirm({ target, saving, onCancel, onConfirm }: DeleteConfirmProps) {
  if (!target) return null;

  return (
    <ConfirmDialog
      open
      title={`删除提示词「${promptHeading(target)}」`}
      description="删除后无法恢复。当前 C 端尚未引用提示词，删除不会影响已有作品。"
      impact={['该提示词将从后台列表中移除', '正在编辑该提示词的其他后台会话将无法再保存']}
      danger
      loading={saving}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
