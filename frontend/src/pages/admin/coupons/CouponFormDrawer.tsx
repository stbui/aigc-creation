/**
 * 优惠券表单抽屉（新建 / 编辑共用）。
 *
 * 一个抽屉承载两种模式：`creating` 决定券码是否可填、标题与提交文案。表单
 * 状态、校验与提交由 `useCouponForm`（react-hook-form + zod）持有；本组件
 * 只描述字段布局。
 *
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。券码在编辑态
 * 不渲染 —— 改券码等于让用户手里已发放的券集体失效。
 */

import {
  type AdminForm,
  ControlledSelectField,
  ControlledTextField,
  FormDrawer,
} from './components';
import { SCOPE_OPTIONS, STATUS_OPTIONS, TYPE_OPTIONS, type FormState } from './constants';
import type { AdminCoupon } from './types';

export function CouponFormDrawer({
  open,
  coupon,
  form,
  creating,
  busy,
  dirty,
  onClose,
  onSubmit,
}: {
  open: boolean;
  coupon: AdminCoupon | null;
  form: AdminForm<FormState>;
  creating: boolean;
  busy: boolean;
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const type = form.watch('type');

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={creating ? '新建优惠券' : coupon ? `编辑优惠券 · ${coupon.code}` : '编辑优惠券'}
      busy={busy}
      dirty={dirty}
      submitLabel={creating ? '创建' : '保存'}
      submitDisabled={!creating && !dirty}
      onSubmit={onSubmit}
    >
      {creating && (
        <ControlledTextField
          control={form.control}
          name="code"
          label="券码"
          required
          hint="用户手动输入此码，创建后不可修改"
          ariaLabel="券码"
          className="w-[240px]"
          placeholder="4~24 位大写字母或数字"
          maxLength={24}
        />
      )}

      <ControlledTextField
        control={form.control}
        name="name"
        label="券名称"
        required
        ariaLabel="券名称"
        placeholder="如: 新客立减 10 元"
        maxLength={60}
      />

      <div className="grid grid-cols-2 gap-4">
        <ControlledSelectField
          control={form.control}
          name="type"
          label="类型"
          ariaLabel="类型"
          options={TYPE_OPTIONS}
          onValueChange={(next, onChange) => {
            // 换类型要清空面额：折扣的万分比与金额的分是两套单位，留着旧值必然算错
            onChange(next);
            form.setValue('value', '', { shouldDirty: true, shouldValidate: false });
          }}
        />
        <ControlledTextField
          control={form.control}
          name="value"
          label={type === 'discount' ? '折扣（万分比）' : '减免金额（元）'}
          required
          hint={type === 'discount' ? '8500 表示 8.5 折' : '表单内填元，入库换算成分'}
          ariaLabel="面额"
          inputMode="decimal"
          placeholder={type === 'discount' ? '8500 = 8.5折' : '10.00'}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="threshold"
          label="使用门槛（元）"
          required
          hint="0 表示无门槛"
          ariaLabel="使用门槛"
          inputMode="decimal"
        />
        <ControlledSelectField
          control={form.control}
          name="scope"
          label="适用范围"
          ariaLabel="适用范围"
          options={SCOPE_OPTIONS}
        />
      </div>

      {form.watch('scope') === 'product' && (
        <p className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs text-muted-foreground">
          商品范围由后端按订单明细校验，此处留空表示不限具体商品（仅限制在指定范围订单内）。
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="totalCount"
          label="发行总量"
          hint="0 表示不限量"
          ariaLabel="发行总量"
          inputMode="numeric"
        />
        <ControlledTextField
          control={form.control}
          name="perUserLimit"
          label="每人限用"
          hint="0 表示不限"
          ariaLabel="每人限用"
          inputMode="numeric"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="validFrom"
          label="生效时间"
          ariaLabel="生效时间"
          type="datetime-local"
        />
        <ControlledTextField
          control={form.control}
          name="validTo"
          label="失效时间"
          ariaLabel="失效时间"
          type="datetime-local"
        />
      </div>

      <ControlledSelectField
        control={form.control}
        name="status"
        label="状态"
        hint="过期、未开始、售罄由时间与库存派生，列表里优先展示派生结果"
        ariaLabel="状态"
        options={STATUS_OPTIONS}
      />
    </FormDrawer>
  );
}
