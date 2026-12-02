import { useCallback, useState } from 'react';
import { type FormState } from './constants';
import { useUnsavedGuard } from './hooks';
import { emptyForm, toLocalInput } from './utils';
import type { AdminCoupon } from './types';

/**
 * 新建 / 编辑共用的表单草稿状态机。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，`FormDrawer` 靠它决定关闭
 * 要不要二次确认（编辑态无改动时禁用保存，避免成功 toast 让人误以为改了什么）。
 * 回填走 `toLocalInput`、提交走 `buildCouponPayload`，面额单位随类型而变
 * （折扣是万分比、其余是分），换算只在提交处发生 —— 草稿里始终是用户输入态。
 *
 * 状态留在 page 层而不是视图内部：视图只在 `open` 为真时渲染内容，把草稿
 * 放进去就得靠 `useEffect` 跟随 `editing` 变化重置，会先渲染上一条记录的
 * 残留值再纠正 —— 表单闪一下旧价格是能被看见的错误。
 *
 * `useUnsavedGuard` 在此挂上：离开页面前的浏览器拦截与「未保存」语义同源。
 */
export function useCouponForm() {
  const [editing, setEditing] = useState<AdminCoupon | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [formBase, setFormBase] = useState<FormState | null>(null);
  const [formError, setFormErrorState] = useState<string | null>(null);

  const open = editing !== null;
  const dirty = Boolean(formBase && JSON.stringify(form) !== JSON.stringify(formBase));
  useUnsavedGuard(dirty);

  const openCreate = useCallback(() => {
    const next = emptyForm();
    setForm(next);
    setFormBase(next);
    setFormErrorState(null);
    setEditing(null);
  }, []);

  const openEdit = useCallback((coupon: AdminCoupon) => {
    const next: FormState = {
      // 券码编辑时留空 = 不改。改券码等于让用户手里的券集体失效
      code: '',
      name: coupon.name,
      type: coupon.type,
      // 折扣是万分比原样；其余是分 → 元
      value: coupon.type === 'discount' ? String(coupon.value) : String(coupon.value / 100),
      // 门槛以**元**载入表单，提交时再换算成分 —— 表单内只保留一种口径
      threshold: String(coupon.thresholdCents / 100),
      scope: coupon.scope,
      totalCount: String(coupon.totalCount),
      perUserLimit: String(coupon.perUserLimit),
      validFrom: toLocalInput(coupon.validFrom),
      validTo: toLocalInput(coupon.validTo),
      status: coupon.status,
    };
    setForm(next);
    setFormBase(next);
    setFormErrorState(null);
    setEditing(coupon);
  }, []);

  const close = useCallback(() => {
    setEditing(null);
    setFormErrorState(null);
  }, []);

  const patch = useCallback((next: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...next }));
  }, []);

  /** 校验失败时把首条错误文案塞进抽屉表单错误态（提交前拦截，不落请求） */
  const setFormError = useCallback((message: string) => {
    setFormErrorState(message);
  }, []);

  return {
    open,
    editing,
    form,
    formBase,
    formError,
    dirty,
    patch,
    setFormError,
    openCreate,
    openEdit,
    close,
  };
}
