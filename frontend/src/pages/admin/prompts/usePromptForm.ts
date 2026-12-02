import { useCallback, useState } from 'react';
import { EMPTY_PROMPT_DRAFT, promptFormSchema, type PromptDraft } from './constants';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { toDraft, toPromptPayload } from './utils';
import type { AdminPrompt } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的提示词表单。
 *
 * 表单状态由 react-hook-form 持有：`useAdminForm` 在打开与切换记录时 `reset`
 * （回填走 `toDraft`，提交走 `toPromptPayload`），`isDirty` 由它派生。正文是
 * 主体，配图 / 标签 / 模态同在一层抽屉。
 *
 * 校验在 `promptFormSchema`：错误按字段落到控件下方；提交处只做裁剪与标签拆分。
 * 页面为新建 / 编辑各挂一份实例，两条写路径互不干扰。
 */
export function usePromptForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void | Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPrompt | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<PromptDraft>({
    schema: promptFormSchema,
    values: editing ? toDraft(editing) : EMPTY_PROMPT_DRAFT,
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((row: AdminPrompt) => {
    setEditing(row);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<PromptDraft, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const payload = toPromptPayload(values);
        return editing
          ? await updateHook.update(editing.id, payload)
          : await createHook.create(payload);
      } finally {
        setBusy(false);
      }
    },
    onDone: async () => {
      close();
      await onSaved?.();
    },
  });

  return { form, formOpen, editing, busy, dirty, openCreate, openEdit, close, submit };
}
