import { FormDrawer } from './components';
import { ProductFormFields } from './ProductFormFields';
import type { ProductDraft } from './constants';

interface CreateViewProps {
  open: boolean;
  draft: ProductDraft;
  dirty: boolean;
  saving: boolean;
  onPatch: (patch: Partial<ProductDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 新建商品。
 *
 * 创建出来一定是下架态（payload 由 `buildProductPayload` 钉死 `status: 'offline'`），
 * 所以说明文案要把这点讲明，运营才知道建完确认无误还得手动上架。
 */
export function CreateView({
  open,
  draft,
  dirty,
  saving,
  onPatch,
  onClose,
  onSubmit,
}: CreateViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title="新建商品"
      description="创建后默认为下架状态"
      busy={saving}
      dirty={dirty}
      submitLabel="创建"
      onSubmit={onSubmit}
    >
      <ProductFormFields draft={draft} onPatch={onPatch} skuLocked={false} />
    </FormDrawer>
  );
}
