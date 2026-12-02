import { useCallback, useState } from 'react';
import { EMPTY_DRAFT, groupFormSchema, type GroupDraft, type OverrideDraft } from './constants';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { toDraft, toGroupPayload } from './utils';
import type { UserGroupView } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的分组表单。
 *
 * 表单状态由 react-hook-form 持有：`useAdminForm` 在打开与切换记录时 `reset`
 * （回填走 `toDraft`，提交走 `toGroupPayload`），`isDirty` 由它派生。
 *
 * 渠道勾选与模型覆盖是结构化的数组字段：仍走 `form.setValue` 维护，不放
 * `useState` —— 否则「有没有改过」的两套状态迟早分叉，关闭确认会漏判。
 *
 * 校验在 `groupFormSchema`：错误按字段落到控件下方；提交处只做单位换算
 * （百分比 → 万分比、积分 → 微积分）。
 */
export function useGroupForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void | Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserGroupView | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<GroupDraft>({
    schema: groupFormSchema,
    values: editing ? toDraft(editing) : EMPTY_DRAFT,
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((group: UserGroupView) => {
    setEditing(group);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const toggleChannel = useCallback(
    (channelId: string) => {
      const current = form.getValues('channelIds');
      form.setValue(
        'channelIds',
        current.includes(channelId)
          ? current.filter((id) => id !== channelId)
          : [...current, channelId],
        { shouldDirty: true, shouldValidate: false },
      );
    },
    [form],
  );

  const addOverride = useCallback(() => {
    form.setValue(
      'overrides',
      [
        ...form.getValues('overrides'),
        { modelKey: '', ratioPercent: '100', pointsPerUsd: '1', pointsPerCny: '0.14' },
      ],
      { shouldDirty: true, shouldValidate: false },
    );
  }, [form]);

  const updateOverride = useCallback(
    (index: number, patch: Partial<OverrideDraft>) => {
      form.setValue(
        'overrides',
        form.getValues('overrides').map((item, i) => (i === index ? { ...item, ...patch } : item)),
        { shouldDirty: true, shouldValidate: false },
      );
    },
    [form],
  );

  const removeOverride = useCallback(
    (index: number) => {
      form.setValue(
        'overrides',
        form.getValues('overrides').filter((_, i) => i !== index),
        { shouldDirty: true, shouldValidate: false },
      );
    },
    [form],
  );

  const submit = useAdminSubmit<GroupDraft, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const body = toGroupPayload(values);
        return editing ? await updateHook.update(editing.id, body) : await createHook.create(body);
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
    editing,
    busy,
    dirty,
    openCreate,
    openEdit,
    close,
    submit,
    toggleChannel,
    addOverride,
    updateOverride,
    removeOverride,
  };
}
