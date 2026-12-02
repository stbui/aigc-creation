import { useCallback, useState } from 'react';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { projectFormSchema, toProjectInput, type ProjectFormValues } from './utils';
import type { AdminProject } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的项目表单。
 *
 * 表单状态由 react-hook-form 持有：`useAdminForm` 在打开与切换记录时 `reset`。
 * 编辑态只改名称，归属用户只读 —— 项目 owner 与素材 owner 必须保持一致。
 *
 * 成功 toast 只在写 hook（`useCreate` / `useUpdate`）里弹一次；本 hook 的
 * `onDone` 只负责关抽屉与刷新，避免同一次保存弹两条成功提示。
 */
export function useProjectForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProject | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<ProjectFormValues>({
    schema: projectFormSchema({ creating: editing === null }),
    values: { name: editing?.name ?? '', ownerId: editing?.ownerId ?? '' },
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((project: AdminProject) => {
    setEditing(project);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<ProjectFormValues, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const input = toProjectInput(values, editing === null);
        return editing
          ? await updateHook.update(editing.id, input.name)
          : await createHook.create(input);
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
