import { FormDrawer } from './components';
import { CouponFormFields } from './CouponFormFields';
import type { FormState } from './constants';

interface CreateViewProps {
  open: boolean;
  form: FormState;
  dirty: boolean;
  busy: boolean;
  onPatch: (patch: Partial<FormState>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 新建优惠券。
 *
 * 券的开关是独立的启停动作，新建后运营按需启用即可，故说明不写「默认下架」。
 * 面额校验与单位换算都在 `buildCouponPayload`，本视图只做外壳与字段。
 */
export function CreateView({
  open,
  form,
  dirty,
  busy,
  onPatch,
  onClose,
  onSubmit,
}: CreateViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title="新建优惠券"
      busy={busy}
      dirty={dirty}
      submitLabel="创建"
      onSubmit={onSubmit}
    >
      <CouponFormFields form={form} onPatch={onPatch} codeLocked={false} />
    </FormDrawer>
  );
}
