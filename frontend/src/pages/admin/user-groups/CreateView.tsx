import { UserGroupFormDrawer } from './UserGroupFormDrawer';
import type { GroupDraft } from './constants';
import type { ChannelOrderItemView } from './types';

interface CreateViewProps {
  open: boolean;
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
 * 新建分组：复用 `UserGroupFormDrawer` 的字段实现，`editing` 传 null 即新建态。
 * 渠道勾选与模型覆盖都在抽屉内部，本视图只负责开关与提交外壳。
 */
export function CreateView({
  open,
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
}: CreateViewProps) {
  return (
    <UserGroupFormDrawer
      open={open}
      editing={null}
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
