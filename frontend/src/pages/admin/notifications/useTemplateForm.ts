import { useCallback, useState } from 'react';
import { useAdminForm, useAdminSubmit, useToast, useUnsavedGuard } from './hooks';
import { adminNotificationsApi } from './api';
import { templateFormSchema, type TemplateForm } from './constants';
import type { MessageTemplateItem } from '../../../types/api';

const EMPTY_FORM: TemplateForm = {
  code: '',
  channel: 'inapp',
  subject: '',
  body: '',
  enabled: true,
};

/**
 * 消息模板表单（新建 / 编辑共用）。
 *
 * 表单状态由 react-hook-form 持有：抽屉常驻不卸载，所以回填不能靠「挂载时
 * 取一次默认值」——`useAdminForm` 在打开与切换记录时 `reset`，`isDirty` 由此
 * 派生出关闭前的丢弃确认。
 *
 * 校验在 `templateFormSchema`（提交时全量跑一次，错误落到字段），提交处只
 * 做 trim 与「空标题按未填处理」这类接口适配。模板总量小，保存成功后调用方
 * reload。
 */
export function useTemplateForm({ onSaved }: { onSaved: () => void | Promise<void> }) {
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MessageTemplateItem | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useAdminForm<TemplateForm>({
    schema: templateFormSchema,
    values: editing
      ? {
          code: editing.code,
          channel: editing.channel,
          subject: editing.subject ?? '',
          body: editing.body,
          enabled: editing.enabled,
        }
      : EMPTY_FORM,
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback((base?: MessageTemplateItem) => {
    setEditing(base ?? null);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<TemplateForm, MessageTemplateItem | null>({
    form,
    submit: async (values) => {
      setSaving(true);
      try {
        return await adminNotificationsApi.upsertTemplate({
          code: values.code.trim(),
          channel: values.channel,
          subject: values.subject.trim() || undefined,
          body: values.body,
          enabled: values.enabled,
        });
      } finally {
        setSaving(false);
      }
    },
    onDone: async () => {
      close();
      await onSaved();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : '保存失败');
    },
  });

  return {
    form,
    formOpen,
    editing,
    saving,
    dirty,
    openCreate,
    close,
    submit,
  };
}
