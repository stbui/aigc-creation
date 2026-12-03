import { CouponFormDrawer } from './CouponFormDrawer';
import type { AdminForm } from './components';
import type { FormState } from './constants';

/** 编辑优惠券视图：只负责挂载编辑态表单。 */
export function EditView({
  open,
  form,
  busy,
  dirty,
  onClose,
  onSubmit,
}: {
  open: boolean;
  form: AdminForm<FormState>;
  busy: boolean;
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <CouponFormDrawer
      open={open}
      form={form}
      creating={false}
      busy={busy}
      dirty={dirty}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
