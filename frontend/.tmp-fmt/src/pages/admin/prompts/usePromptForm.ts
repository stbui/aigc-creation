import { useCallback, useState } from 'react';
import { useUnsavedGuard } from './hooks';
import { EMPTY_PROMPT_DRAFT, type PromptDraft } from './constants';
import { buildPromptPayload, toDraft } from './utils';
import type { AdminPrompt } from './types';

/**
 * 新建 / 编辑共用的提示词草稿状态机。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，`FormDrawer` 靠它决定关闭
 * 要不要二次确认。回填走 `toDraft`、提交走 `buildPromptPayload`，校验在提交处
 * 集中返回首条错误文案 —— 本状态机只做受控输入，不做校验。
 *
 * 状态留在 page 层而不是视图内部：视图只在 `open` 为真时渲染内容，把草稿放
 * 进去就得靠 `useEffect` 跟随 `editing` 变化重置，会先渲染上一条记录的残留值
 * 再纠正 —— 表单闪一下旧内容是能被看见的错误。
 */
export function usePromptForm() {
  const [editing, setEditing] = useState<AdminPrompt | null>(null);
  const [draft, setDraft] = useState<PromptDraft>(EMPTY_PROMPT_DRAFT);
  const [draftBase, setDraftBase] = useState<PromptDraft>(EMPTY_PROMPT_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);

  const open = editing !== null;
  const isDirty = open && JSON.stringify(draft) !== JSON.stringify(draftBase);
  useUnsavedGuard(Boolean(isDirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setDraft(EMPTY_PROMPT_DRAFT);
    setDraftBase(EMPTY_PROMPT_DRAFT);
    setFormError(null);
  }, []);

  const openEdit = useCallback((row: AdminPrompt) => {
    const next = toDraft(row);
    setEditing(row);
    setDraft(next);
    setDraftBase(next);
    setFormError(null);
  }, []);

  const close = useCallback(() => {
    setEditing(null);
    setFormError(null);
  }, []);

  const patch = useCallback((next: Partial<PromptDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
  }, []);

  /** 校验失败时把首条错误文案塞进抽屉表单错误态（提交前拦截，不落请求） */
  const setFormErrorMessage = useCallback((message: string) => {
    setFormError(message);
  }, []);

  return {
    open,
    editing,
    draft,
    formError,
    isDirty,
    patch,
    setFormError: setFormErrorMessage,
    openCreate,
    openEdit,
    close,
  };
}

// 重新导出提交校验，供 page 在 save 时复用同一份口径
export { buildPromptPayload };
