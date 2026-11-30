import { CampaignFormDrawer } from './CampaignFormDrawer';
import type { FormState } from './constants';
import type { AdminCampaign } from './types';

interface CreateViewProps {
  open: boolean;
  form: FormState;
  formError: string | null;
  formDirty: boolean;
  busy: boolean;
  onPatch: (patch: Partial<FormState>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 新建活动：复用 `CampaignFormDrawer` 的字段实现，`editing` 传 null 即新建态。
 * 券码/类型等按类型切换的字段都在抽屉内部，本视图只负责开关与提交外壳。
 */
export function CreateView({
  open,
  form,
  formError,
  formDirty,
  busy,
  onPatch,
  onClose,
  onSubmit,
}: CreateViewProps) {
  return (
    <CampaignFormDrawer
      open={open}
      editing={null}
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
