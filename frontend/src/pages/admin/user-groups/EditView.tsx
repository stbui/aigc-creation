import { UserGroupFormDrawer } from './UserGroupFormDrawer';
import type { GroupDraft } from './constants';
import type { ChannelOrderItemView, UserGroupView } from './types';

interface EditViewProps {
  open: boolean;
  editing: UserGroupView | null;
  draft: GroupDraft;
  isDirty: boolean;
  saving: boolean;
  writable: boolean;
  channels: ChannelOrderItemView[];
  onPatch: (patch: Partial<GroupDraft>) => void;
  onToggleChannel: (channelId: string) => void;
  onAddOverride: () => void;
  onUpdateOverride: (index: number, patch: Partial<GroupDraft['overrides'][number]>) => void;
  onRemoveOverride: (index: number) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 编辑分组：复用 `UserGroupFormDrawer` 的字段实现，`editing` 传当前分组即编辑态。
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。
 */
export function EditView({
  open,
  editing,
  draft,
  isDirty,
  saving,
  writable,
  channels,
  onPatch,
  onToggleChannel,
  onAddOverride,
  onUpdateOverride,
  onRemoveOverride,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <UserGroupFormDrawer
      open={open}
      editing={editing}
      draft={draft}
      formDirty={isDirty}
      saving={saving}
      writable={writable}
      channels={channels}
      onPatch={onPatch}
      onToggleChannel={onToggleChannel}
      onAddOverride={onAddOverride}
      onUpdateOverride={onUpdateOverride}
      onRemoveOverride={onRemoveOverride}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
