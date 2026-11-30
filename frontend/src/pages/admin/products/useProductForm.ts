import { useCallback, useMemo, useState } from 'react';
import { EMPTY_DRAFT, type ProductDraft } from './constants';
import { useUnsavedGuard } from './hooks';
import { toDraft } from './utils';
import type { AdminProduct } from './types';

/**
 * 新建 / 编辑共用的表单草稿状态机。
 *
 * 草稿与「基线」各存一份：`dirty` 由两者比对得出，`FormDrawer` 靠它决定关闭
 * 要不要二次确认。回填走 `toDraft`、提交走 `buildProductPayload`，金额与换算
 * 只在这两处发生，草稿里始终是字符串。
 *
 * 状态留在 page 层而不是各视图内部：视图只在 `open` 为真时渲染内容，把草稿
 * 放进去就得靠 `useEffect` 跟随 `editing` 变化重置，会先渲染上一条记录的
 * 残留值再纠正 —— 表单闪一下旧价格是能被看见的错误。
 *
 * `useUnsavedGuard` 在此挂上：离开页面前的浏览器拦截与「未保存」语义同源，
 * 不让调用方各挂一次。
 */
export function useProductForm() {
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [draftBase, setDraftBase] = useState<ProductDraft>(EMPTY_DRAFT);

  const open = creating || editing !== null;
  const dirty = useMemo(
    () => open && JSON.stringify(draft) !== JSON.stringify(draftBase),
    [open, draft, draftBase],
  );
  useUnsavedGuard(dirty);

  const openCreate = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    setDraftBase(EMPTY_DRAFT);
    setEditing(null);
    setCreating(true);
  }, []);

  const openEdit = useCallback((product: AdminProduct) => {
    const next = toDraft(product);
    setDraft(next);
    setDraftBase(next);
    setEditing(product);
    setCreating(false);
  }, []);

  const close = useCallback(() => {
    setCreating(false);
    setEditing(null);
  }, []);

  const patch = useCallback((next: Partial<ProductDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
  }, []);

  return { open, creating, editing, draft, dirty, patch, openCreate, openEdit, close };
}
