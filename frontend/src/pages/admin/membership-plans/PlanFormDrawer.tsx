import {
  type AdminForm,
  ControlledNumberAsStringField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextField,
  FormDrawer,
} from './components';
import type { PlanDraft } from './constants';
import type { AdminMembershipPlan } from './types';

/**
 * 会员套餐表单抽屉（新建 / 编辑共用）。
 *
 * 编码在编辑态禁用：订单与外部对账靠它认套餐，改了等于让存量会员断链。
 * 金额与倍率在草稿里都是字符串（避免每次输入做有损转换），换算只在回填与
 * 提交两处发生 —— 本组件只负责字段布局，校验在 `planFormSchema`。
 *
 * 「会员分组」必须显式选：分组决定该等级用户可见的渠道与价格倍率。留空
 * （默认分组）意味着所有等级共用同一套可见性与倍率，运营以为配了专属权益
 * 却毫无效果 —— 所以这一项和快速通道、折扣放在同一区。
 */
export function PlanFormDrawer({
  open,
  plan,
  form,
  creating,
  busy,
  dirty,
  groupChoices,
  onClose,
  onSubmit,
}: {
  open: boolean;
  plan: AdminMembershipPlan | null;
  form: AdminForm<PlanDraft>;
  creating: boolean;
  busy: boolean;
  dirty: boolean;
  groupChoices: Array<{ value: string; label: string }>;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const codeLocked = !creating;
  const userGroupCode = form.watch('userGroupCode');

  /*
   * 存量套餐可能指向已被删除的分组（后端只在保存时校验存在性）。
   * 不回填一个占位项的话，radix Select 找不到匹配项会显示空白，看上去
   * 像「默认分组」；实际仍是一个失效编码。这里显式标出来。
   */
  const groupSelectOptions =
    userGroupCode && !groupChoices.some((option) => option.value === userGroupCode)
      ? [
          ...groupChoices,
          {
            value: userGroupCode,
            label: groupChoices.length > 0 ? `分组 ${userGroupCode}（已失效）` : userGroupCode,
          },
        ]
      : groupChoices;

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title={creating ? '新建会员套餐' : '编辑会员套餐'}
      description={
        creating
          ? '创建后默认为下架状态'
          : plan
            ? `编码 ${plan.code} 不可修改；新价格只影响之后的订单`
            : undefined
      }
      busy={busy}
      dirty={dirty}
      submitLabel={creating ? '创建' : '保存修改'}
      submitDisabled={!creating && !dirty}
      onSubmit={onSubmit}
    >
      <div className="grid grid-cols-2 gap-3">
        <ControlledTextField
          control={form.control}
          name="code"
          label="套餐编码"
          required
          disabled={codeLocked}
          hint={codeLocked ? '创建后不可修改' : '小写字母、数字、下划线或短横线'}
          ariaLabel="套餐编码"
          placeholder="如 pro"
          maxLength={40}
        />
        <ControlledTextField
          control={form.control}
          name="name"
          label="套餐名称"
          required
          ariaLabel="套餐名称"
          placeholder="如 专业会员"
          maxLength={40}
        />
      </div>

      <ControlledTextField
        control={form.control}
        name="description"
        label="套餐说明"
        hint="展示在 C 端会员卡上"
        ariaLabel="套餐说明"
        placeholder="一句话说明适合谁"
        maxLength={300}
      />

      <div className="grid grid-cols-2 gap-3">
        <ControlledTextField
          control={form.control}
          name="priceYuan"
          label="订阅价（元）"
          required
          hint="整数分入库；free 套餐必须为 0"
          ariaLabel="订阅价"
          placeholder="如 29.00"
        />
        <ControlledNumberAsStringField
          control={form.control}
          name="durationDays"
          label="周期（天）"
          hint="0 = 永久，仅 free 套餐可用"
          ariaLabel="周期天数"
          min={0}
          max={3650}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ControlledNumberAsStringField
          control={form.control}
          name="monthlyCredits"
          label="每月赠送积分"
          ariaLabel="每月赠送积分"
          min={0}
        />
        <ControlledNumberAsStringField
          control={form.control}
          name="maxConcurrent"
          label="并发任务上限"
          hint="0 = 不限"
          ariaLabel="并发任务上限"
          min={0}
          max={100}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <ControlledNumberAsStringField
          control={form.control}
          name="discountPercent"
          label="加油包折扣"
          hint="100 = 无折扣，95 = 95 折"
          ariaLabel="加油包折扣"
          min={1}
          max={100}
        />
        <ControlledNumberAsStringField
          control={form.control}
          name="sortOrder"
          label="排序"
          hint="数字越小越靠前"
          ariaLabel="排序"
        />
      </div>

      <ControlledSelectField
        control={form.control}
        name="userGroupCode"
        label="会员分组"
        hint="决定该等级用户可见的渠道与价格倍率；留空 = 默认分组"
        ariaLabel="会员分组"
        allowClear
        clearLabel="默认分组"
        options={groupSelectOptions}
      />

      <ControlledSwitchField
        control={form.control}
        name="fastChannel"
        label="专享快速通道"
        hint="开启后该套餐会员走快速生成队列"
        ariaLabel="专享快速通道"
      />
    </FormDrawer>
  );
}
