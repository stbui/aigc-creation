import { useCallback, useState } from 'react';
import { useUnsavedGuard } from './hooks';
import { adminNotificationsApi } from './api';
import type { TemplateForm } from './TemplateDrawer';
import type { MessageTemplateItem } from '../../../types/api';

const EMPTY_FORM: TemplateForm = {
  code: '',
  channel: 'inapp',
  subject: '',
  body: '',
  enabled: true,
};

/**
 * 消息模板的草稿状态机（新建 / 编辑共用）。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，抽屉靠它决定关闭要不要二次确认。
 * 校验（编码、正文非空）集中在 `save` 里，失败把首条错误塞进 `formError`，不落请求。
 * 模板总量小，保存成功后由调用方 reload。
 */
export function useTemplateForm({ onSaved }: { onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState<TemplateForm>(EMPTY_FORM);
  const [formBase, setFormBase] = useState<TemplateForm | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MessageTemplateItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dirty = Boolean(formOpen && formBase && JSON.stringify(form) !== JSON.stringify(formBase));
  useUnsavedGuard(dirty);

  const openCreate = useCallback((base?: MessageTemplateItem) => {
    setEditing(base ?? null);
    const next: TemplateForm = base
      ? {
          code: base.code,
          channel: base.channel,
          subject: base.subject ?? '',
          body: base.body,
          enabled: base.enabled,
        }
      : { ...EMPTY_FORM };
    setForm(next);
    setFormBase(next);
    setFormError(null);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const save = useCallback(async () => {
    const code = form.code.trim();
    if (!code) {
      setFormError('请填写模板编码');
      return;
    }
    if (!form.body.trim()) {
      setFormError('模板正文不能为空');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await adminNotificationsApi.upsertTemplate({
        code,
        channel: form.channel,
        subject: form.subject.trim() || undefined,
        body: form.body,
        enabled: form.enabled,
      });
      setFormOpen(false);
      await onSaved();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }, [form, onSaved]);

  return {
    form,
    setForm,
    formOpen,
    editing,
    formError,
    saving,
    dirty,
    openCreate,
    close,
    save,
  };
}
