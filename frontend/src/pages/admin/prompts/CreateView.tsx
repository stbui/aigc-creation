import { PromptFormDrawer } from './PromptFormDrawer';
import type { PromptDraft } from './constants';
import type { AdminPrompt } from './types';

interface CreateViewProps {
  open: boolean;
  draft: PromptDraft;
  formError: string | null;
  isDirty: boolean;
  busy: boolean;
  categories: string[];
  onPatch: (patch: Partial<PromptDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 新建提示词：复用 `PromptFormDrawer` 的字段实现，`editing` 传 null 即新建态。
 * 正文是主体，配图 / 标签 / 模态都在抽屉内部。
 */
export function CreateView({
  open,
  draft,
  formError,
  isDirty,
  busy,
  categories,
  onPatch,
  onClose,
  onSubmit,
}: CreateViewProps) {
  return (
    <PromptFormDrawer
      open={open}
      editing={null}
      draft={draft}
      formError={formError}
      formDirty={isDirty}
      busy={busy}
      categories={categories}
      onPatch={onPatch}
      onClose={onClose}
      onSave={onSubmit}
    />
  );
}
