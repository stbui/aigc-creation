import { useCallback, useState } from 'react';
import { EMPTY_DRAFT, productFormSchema, type ProductDraft } from './constants';
import { useAdminForm, useAdminSubmit, useUnsavedGuard } from './hooks';
import { toDraft, toProductPayload } from './utils';
import type { AdminProduct } from './types';
import type { WriteRun } from './useWriteLock';
import { useCreate } from './useCreate';
import { useUpdate } from './useUpdate';

/**
 * 新建 / 编辑共用的商品表单。
 *
 * 表单状态由 react-hook-form 持有：`useAdminForm` 在打开与切换记录时 `reset`
 * （回填走 `toDraft`，提交走 `toProductPayload`），`isDirty` 由它派生 —— 抽屉
 * 常驻不卸载，也就不存在「先渲染上一条记录再纠正」的闪值。
 *
 * 校验在 `productFormSchema`：错误按字段落到控件下方，提交处只做单位换算
 * （元 → 分）与按上架策略裁剪专属字段。
 *
 * 页面为新建 / 编辑各挂一份实例，两条写路径互不干扰。
 */
export function useProductForm({
  run,
  onSaved,
}: {
  run: WriteRun;
  /** 保存后刷新列表；写锁已带 reload 的页面可省略 */
  onSaved?: () => void | Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [busy, setBusy] = useState(false);

  const createHook = useCreate(run);
  const updateHook = useUpdate(run);

  const form = useAdminForm<ProductDraft>({
    schema: productFormSchema({ creating: editing === null }),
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

  const openEdit = useCallback((product: AdminProduct) => {
    setEditing(product);
    setFormOpen(true);
  }, []);

  const close = useCallback(() => setFormOpen(false), []);

  const submit = useAdminSubmit<ProductDraft, unknown>({
    form,
    submit: async (values) => {
      if (busy) return null;
      setBusy(true);
      try {
        const payload = toProductPayload(values);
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

  return { form, formOpen, editing, busy, dirty, openCreate, openEdit, close, submit };
}
