import { FormDrawer } from './components';
import { PlanFormFields } from './PlanFormFields';
import type { PlanDraft } from './constants';
import type { AdminMembershipPlan } from './types';

interface EditViewProps {
  open: boolean;
  plan: AdminMembershipPlan | null;
  draft: PlanDraft;
  dirty: boolean;
  saving: boolean;
  groupChoices: Array<{ value: string; label: string }>;
  onPatch: (patch: Partial<PlanDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

/**
 * 编辑会员套餐。
 *
 * 编码禁用并在说明里给出原值：订单与外部对账靠编码认套餐，改了就断链。
 * 改价与改权益只影响之后的订单，存量会员按订阅上的权益快照执行 ——
 * 这条口径写在说明里，运营才不会以为保存后已付费用户的价格也跟着变。
 */
export function EditView({
  open,
  plan,
  draft,
  dirty,
  saving,
  groupChoices,
  onPatch,
  onClose,
  onSubmit,
}: EditViewProps) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title="编辑会员套餐"
      description={plan ? `编码 ${plan.code} 不可修改；新价格只影响之后的订单` : undefined}
      busy={saving}
      dirty={dirty}
      submitLabel="保存修改"
      onSubmit={onSubmit}
    >
      <PlanFormFields
        draft={draft}
        onPatch={onPatch}
        codeLocked
        groupChoices={groupChoices}
      />
    </FormDrawer>
  );
}
