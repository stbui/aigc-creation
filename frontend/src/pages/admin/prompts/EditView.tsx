import { PromptFormDrawer } from './PromptFormDrawer';
import type { PromptDraft } from './constants';
import type { AdminPrompt } from './types';

interface EditViewProps {
  open: boolean;
  editing: AdminPrompt | null;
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
 * 编辑提示词：复用 `PromptFormDrawer` 的字段实现，`editing` 传当前提示词即编辑态。
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。
 */
export function EditView({
  open,
  editing,
  draft,
  formError,
  isDirty,
  busy,
  categories,
  onPatch,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <PromptFormDrawer
      open={open}
      editing={editing}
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
