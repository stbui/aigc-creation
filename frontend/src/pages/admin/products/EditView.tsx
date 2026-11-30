import { FormDrawer } from './components';
import { ProductFormFields } from './ProductFormFields';
import type { ProductDraft } from './constants';
import type { AdminProduct } from './types';

interface EditViewProps {
  open: boolean;
  product: AdminProduct | null;
  draft: ProductDraft;
  dirty: boolean;
  saving: boolean;
  onPatch: (patch: Partial<ProductDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 编辑商品。
 *
 * SKU 禁用并在说明里给出原值：订单与外部对账靠它认商品，改了就断链。
 * 改价与改权益只影响之后的订单，历史订单按下单时的快照结算 ——
 * 这条口径写在说明里，运营才不会以为保存后已付费用户价格也跟着变。
 */
export function EditView({
  open,
  product,
  draft,
  dirty,
  saving,
  onPatch,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title="编辑商品"
      description={
        product
          ? `SKU ${product.sku} 不可修改；新价格只影响之后的订单`
          : undefined
      }
      busy={saving}
      dirty={dirty}
      submitLabel="保存修改"
      onSubmit={onSubmit}
    >
      <ProductFormFields
        draft={draft}
        onPatch={onPatch}
        skuLocked
        stockSold={product?.stockSold}
        stockReserved={product?.stockReserved}
      />
    </FormDrawer>
  );
}
