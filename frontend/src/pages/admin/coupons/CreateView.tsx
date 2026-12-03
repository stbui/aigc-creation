import { CouponFormDrawer } from './CouponFormDrawer';
import type { AdminForm } from './components';
import type { FormState } from './constants';

/** 新建优惠券视图：只负责挂载新建态表单。 */
export function CreateView({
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
      creating
      busy={busy}
      dirty={dirty}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
