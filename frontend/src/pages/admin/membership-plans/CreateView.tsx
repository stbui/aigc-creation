import { FormDrawer } from './components';
import { PlanFormFields } from './PlanFormFields';
import type { PlanDraft } from './constants';

interface CreateViewProps {
  open: boolean;
  draft: PlanDraft;
  dirty: boolean;
  saving: boolean;
  groupChoices: Array<{ value: string; label: string }>;
  onPatch: (patch: Partial<PlanDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 新建会员套餐。
 *
 * 编码此刻可填（编辑态才锁），提交后一定是下架态 —— 说明文案要把这点讲明，
 * 否则运营以为建完即售。
 */
export function CreateView({
  open,
  draft,
  dirty,
  saving,
  groupChoices,
  onPatch,
  onClose,
  onSubmit,
}: CreateViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title="新建会员套餐"
      description="创建后默认为下架状态"
      busy={saving}
      dirty={dirty}
      submitLabel="创建"
      onSubmit={onSubmit}
    >
      <PlanFormFields
        draft={draft}
        onPatch={onPatch}
        codeLocked={false}
        groupChoices={groupChoices}
      />
    </FormDrawer>
  );
}
