import { CampaignFormDrawer } from './CampaignFormDrawer';
import type { FormState } from './constants';
import type { AdminCampaign } from './types';

interface EditViewProps {
  open: boolean;
  coupon: AdminCampaign | null;
  form: FormState;
  formError: string | null;
  formDirty: boolean;
  busy: boolean;
  onPatch: (patch: Partial<FormState>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 编辑活动：复用 `CampaignFormDrawer` 的字段实现，`editing` 传当前活动即编辑态。
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。
 */
export function EditView({
  open,
  coupon,
  form,
  formError,
  formDirty,
  busy,
  onPatch,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <CampaignFormDrawer
      open={open}
      editing={coupon}
      form={form}
      formError={formError}
      formDirty={formDirty}
      busy={busy}
      onPatch={onPatch}
      onClose={onClose}
      onSave={onSubmit}
    />
  );
}
