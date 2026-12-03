import { useCallback, useState } from 'react';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { couponFormSchema, type FormState } from './constants';
import { emptyForm, toCouponPayload, toLocalInput } from './utils';
import type { AdminCoupon } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的优惠券表单。
 *
 * 表单状态由 react-hook-form 持有：抽屉常驻不卸载，`useAdminForm` 在打开与
 * 切换记录时 `reset`（回填走 `toLocalInput`、`toAdminForm`），`isDirty` 由此
 * 派生 —— 编辑态无改动时禁用保存，避免成功 toast 让人误以为改了什么。
 *
 * 校验在 `couponFormSchema`（提交时全量一次，错误按字段落到控件下方），
 * 提交处只做单位换算（`toCouponPayload`）：草稿里始终是用户输入态。
 *
 * 状态留在抽屉里而不是页面：两条写路径（新建 / 编辑）各自是一份独立表单，
 * 同一时刻只有一层抽屉挂载，不存在「切记录闪旧值」。
 */
export function useCouponForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCoupon | null>(null);
  const [busy, setBusy] = useState(false);

  const create = useCreate(run);
  const update = useUpdate(run);

  const form = useAdminForm<FormState>({
    schema: couponFormSchema({ creating: editing === null }),
    values: editing ? toDraftForForm(editing) : emptyForm(),
    recordKey: editing?.id ?? 'new',
    open: formOpen,
  });

  const dirty = formOpen && form.formState.isDirty;
  useUnsavedGuard(Boolean(dirty));

  const openCreate = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((coupon: AdminCoupon) => {
    setEditing(coupon);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<FormState, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const payload = toCouponPayload(values, editing);
        return editing ? await update.update(editing.id, payload) : await create.create(payload);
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
  };
}

/** 编辑回填：券码留空 = 不改。 */
function toDraftForForm(coupon: AdminCoupon): FormState {
  return {
    code: '',
    name: coupon.name,
    type: coupon.type,
    // 折扣是万分比原样；其余是分 → 元
    value: coupon.type === 'discount' ? String(coupon.value) : String(coupon.value / 100),
    // 门槛以**元**载入表单，提交时再换算成分 —— 表单内只保留一种口径
    threshold: String(coupon.thresholdCents / 100),
    scope: coupon.scope,
    productIds: coupon.productIds,
    totalCount: String(coupon.totalCount),
    perUserLimit: String(coupon.perUserLimit),
    validFrom: toLocalInput(coupon.validFrom),
    validTo: toLocalInput(coupon.validTo),
    status: coupon.status,
  };
}
