import { FormDrawer } from './components';
import { CouponFormFields } from './CouponFormFields';
import type { AdminCoupon } from './types';
import type { FormState } from './constants';

interface EditViewProps {
  open: boolean;
  coupon: AdminCoupon | null;
  form: FormState;
  dirty: boolean;
  busy: boolean;
  onPatch: (patch: Partial<FormState>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 编辑优惠券。
 *
 * 券码创建后不可改，编辑态字段区不渲染券码输入框、抽屉标题带上原券码供核对。
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。
 */
export function EditView({
  open,
  coupon,
  form,
  dirty,
  busy,
  onPatch,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={coupon ? `编辑优惠券 · ${coupon.code}` : '编辑优惠券'}
      busy={busy}
      dirty={dirty}
      submitLabel="保存"
      submitDisabled={Boolean(coupon) && !dirty}
      onSubmit={onSubmit}
    >
      <CouponFormFields form={form} onPatch={onPatch} codeLocked />
    </FormDrawer>
  );
}
