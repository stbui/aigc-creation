import { useCallback, useState } from 'react';
import { useUnsavedGuard } from './hooks';
import { buildCampaignPayload, emptyForm, toLocalInput } from './utils';
import type { FormState } from './constants';
import type { AdminCampaign } from './types';

/**
 * 新建 / 编辑共用的活动表单草稿状态机。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，`FormDrawer` 靠它决定关闭
 * 要不要二次确认（编辑态无改动时禁用保存，避免成功 toast 让人误以为改了什么）。
 * 回填走 `toLocalInput`、提交走 `buildCampaignPayload`，面额单位随类型而变
 * （折扣是万分比、其余是分），换算只在提交处发生 —— 草稿里始终是用户输入态。
 *
 * 状态留在 page 层而不是视图内部：视图只在 `open` 为真时渲染内容，把草稿放
 * 进去就得靠 `useEffect` 跟随 `editing` 变化重置，会先渲染上一条记录的残留
 * 值再纠正 —— 表单闪一下旧价格是能被看见的错误。
 */
export function useCampaignForm() {
  const [editing, setEditing] = useState<AdminCampaign | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [formBase, setFormBase] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const open = editing !== null;
  const dirty = Boolean(open && formBase && JSON.stringify(form) !== JSON.stringify(formBase));
  useUnsavedGuard(dirty);

  const openCreate = useCallback(() => {
    const next = emptyForm();
    setForm(next);
    setFormBase(next);
    setFormError(null);
    setEditing(null);
  }, []);

  const openEdit = useCallback((c: AdminCampaign) => {
    setEditing(c);
    const p = c.payload ?? {};
    const next: FormState = {
      name: c.name,
      type: c.type,
      startAt: toLocalInput(c.startAt),
      endAt: toLocalInput(c.endAt),
      startAtRaw: c.startAt,
      endAtRaw: c.endAt,
      status: c.status,
      onlyNewUsers: !!c.audience?.onlyNewUsers,
      productId: p.productId ?? '',
      // 表单内统一存「元」，提交时再换算成分 —— 避免编辑回填后又乘一次 100
      priceCents: p.priceCents !== undefined ? String(p.priceCents / 100) : '',
      capabilityIds: (p.capabilityIds ?? []).join(','),
      title: p.title ?? '',
      body: p.body ?? '',
      ctaText: p.ctaText ?? '',
      ctaUrl: p.ctaUrl ?? '',
    };
    setForm(next);
    setFormBase(next);
    setFormError(null);
  }, []);

  const close = useCallback(() => {
    setEditing(null);
    setFormError(null);
  }, []);

  const patch = useCallback((next: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...next }));
  }, []);

  /** 校验失败时把首条错误文案塞进抽屉表单错误态（提交前拦截，不落请求） */
  const setFormErrorMessage = useCallback((message: string) => {
    setFormError(message);
  }, []);

  return {
    open,
    editing,
    form,
    formError,
    dirty,
    patch,
    setFormError: setFormErrorMessage,
    openCreate,
    openEdit,
    close,
  };
}

// 重新导出提交校验，供 page 在 save 时复用同一份口径
export { buildCampaignPayload };
