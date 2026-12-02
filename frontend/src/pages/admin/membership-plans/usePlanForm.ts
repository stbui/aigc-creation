import { useCallback, useState } from 'react';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { EMPTY_DRAFT, planFormSchema, type PlanDraft } from './constants';
import { toDraft, toPlanPayload } from './utils';
import type { AdminMembershipPlan } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的会员套餐表单。
 *
 * 表单状态由 react-hook-form 持有：抽屉常驻不卸载，`useAdminForm` 在打开与
 * 切换记录时 `reset`（回填走 `toDraft`，提交走 `toPlanPayload`）。金额与倍率
 * 的换算只在这两处发生，表单里始终是字符串。
 *
 * 校验在 `planFormSchema`：`creating` 决定编码是否必填，`editingCode` 决定
 * `free` 套餐是否允许 0 天周期。错误按字段落到控件下方。
 */
export function usePlanForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void | Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminMembershipPlan | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<PlanDraft>({
    schema: planFormSchema({ creating, editingCode: editing?.code ?? null }),
    values: editing ? toDraft(editing) : EMPTY_DRAFT,
    recordKey: creating ? 'new' : (editing?.id ?? 'closed'),
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setCreating(true);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((plan: AdminMembershipPlan) => {
    setEditing(plan);
    setCreating(false);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => {
    setFormOpen(false);
    setCreating(false);
    setEditing(null);
  }, []);

  const submit = useAdminSubmit<PlanDraft, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const payload = toPlanPayload(values);
        return editing
          ? await updateHook.update(editing.id, payload.update)
          : await createHook.create(payload.create);
      } finally {
        setBusy(false);
      }
    },
    onDone: async () => {
      close();
      await onSaved?.();
    },
  });

  return {
    form,
    formOpen,
    creating,
    editing,
    busy,
    dirty,
    openCreate,
    openEdit,
    close,
    submit,
  };
}
