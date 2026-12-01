import {
  FormField,
  SelectField,
  TextField,
} from './components';
import {
  SCOPE_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  type CouponScope,
  type CouponStatus,
  type CouponType,
  type FormState,
} from './constants';

interface CouponFormFieldsProps {
  form: FormState;
  onPatch: (patch: Partial<FormState>) => void;
  /** 编辑态禁用券码：改券码等于让用户手里已发放的券集体失效 */
  codeLocked: boolean;
}

/**
 * 新建 / 编辑优惠券的字段区。
 *
 * 面额语义随类型而变（折扣是万分比、其余是分），展示与提交都必须先看 `type`，
 * 不能统一按元处理。金额单位一律在 `buildCouponPayload` 换算一次 —— 这里
 * 只做受控输入，不做校验（校验也集中在那里，返回首条错误文案）。
 *
 * 换类型要清空面额：折扣的万分比与金额的分是两套单位，留着旧值必然算错。
 */
export function CouponFormFields({ form, onPatch, codeLocked }: CouponFormFieldsProps) {
  return (
    <>
      {!codeLocked && (
        <FormField label="券码" hint="用户手动输入此码。创建后不可修改。">
          <TextField
            ariaLabel="券码"
            value={form.code}
            placeholder="4~24 位大写字母或数字"
            maxLength={24}
            onChange={(value) => onPatch({ code: value.toUpperCase() })}
          />
        </FormField>
      )}

      <FormField label="券名称">
        <TextField
          ariaLabel="券名称"
          value={form.name}
          placeholder="如: 新客立减 10 元"
          maxLength={60}
          onChange={(value) => onPatch({ name: value })}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="类型">
          <SelectField
            ariaLabel="类型"
            value={form.type}
            onChange={(value) => onPatch({ type: value as CouponType, value: '' })}
            options={TYPE_OPTIONS}
          />
        </FormField>
        <FormField
          label={form.type === 'discount' ? '折扣 (万分比)' : '减免金额 (元)'}
          hint={form.type === 'discount' ? '8500 表示 8.5 折' : '表单内填元，入库换算成分'}
        >
          <TextField
            ariaLabel="面额"
            inputMode="decimal"
            value={form.value}
            placeholder={form.type === 'discount' ? '8500 = 8.5折' : '10.00'}
            onChange={(value) => onPatch({ value })}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="使用门槛 (元)" hint="0 表示无门槛">
          <TextField
            ariaLabel="使用门槛"
            inputMode="decimal"
            value={form.threshold}
            onChange={(value) => onPatch({ threshold: value })}
          />
        </FormField>
        <FormField label="适用范围">
          <SelectField
            ariaLabel="适用范围"
            value={form.scope}
            onChange={(value) => onPatch({ scope: value as CouponScope })}
            options={SCOPE_OPTIONS}
          />
        </FormField>
      </div>

      {form.scope === 'product' && (
        <p className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs text-muted-foreground">
          商品范围由后端按订单明细校验，此处留空表示不限具体商品（仅限制在指定范围订单内）。
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormField label="发行总量" hint="0 表示不限量">
          <TextField
            ariaLabel="发行总量"
            inputMode="numeric"
            value={form.totalCount}
            onChange={(value) => onPatch({ totalCount: value })}
          />
        </FormField>
        <FormField label="每人限用" hint="0 表示不限">
          <TextField
            ariaLabel="每人限用"
            inputMode="numeric"
            value={form.perUserLimit}
            onChange={(value) => onPatch({ perUserLimit: value })}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="生效时间">
          <TextField
            ariaLabel="生效时间"
            type="datetime-local"
            value={form.validFrom}
            onChange={(value) => onPatch({ validFrom: value })}
          />
        </FormField>
        <FormField label="失效时间">
          <TextField
            ariaLabel="失效时间"
            type="datetime-local"
            value={form.validTo}
            onChange={(value) => onPatch({ validTo: value })}
          />
        </FormField>
      </div>

      <FormField label="状态" hint="过期、未开始、售罄由时间与库存派生，列表里优先展示派生结果">
        <SelectField
          ariaLabel="状态"
          value={form.status}
          onChange={(value) => onPatch({ status: value as CouponStatus })}
          options={STATUS_OPTIONS}
        />
      </FormField>
    </>
  );
}
