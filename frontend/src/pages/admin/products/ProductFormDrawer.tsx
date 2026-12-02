/**
 * 商品表单抽屉（新建 / 编辑共用）。
 *
 * 金额在表单里留字符串，换算只在 `toDraft` 回填与 `toProductPayload` 提交两处
 * 发生 —— 本组件只负责字段布局，校验在 `productFormSchema`。
 *
 * SKU 创建后不可改：编辑态禁用并在说明里给出原值，历史订单与外部对账都靠它
 * 认商品。上架策略切回「不限量」会清空库存与售卖窗口，故只渲染当前策略的
 * 专属字段。
 */

import {
  type AdminForm,
  ControlledSelectField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
} from './components';
import {
  CURRENCY_OPTIONS,
  GRANT_TYPE_OPTIONS,
  SALE_STRATEGY_LABELS,
  SALE_STRATEGY_OPTIONS,
  type ProductDraft,
} from './constants';
import type { AdminProduct } from './types';
import { currencySymbol } from './utils';

export function ProductFormDrawer({
  open,
  product,
  form,
  creating,
  busy,
  dirty,
  onClose,
  onSubmit,
}: {
  open: boolean;
  product: AdminProduct | null;
  form: AdminForm<ProductDraft>;
  creating: boolean;
  busy: boolean;
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const saleStrategy = form.watch('saleStrategy');
  const currency = form.watch('currency');
  const grantType = form.watch('grantType');
  const skuLocked = !creating;

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title={creating ? '新建商品' : '编辑商品'}
      description={
        creating
          ? '创建后默认为下架状态'
          : product
            ? `SKU ${product.sku} 不可修改；新价格只影响之后的订单`
            : undefined
      }
      busy={busy}
      dirty={dirty}
      submitLabel={creating ? '创建' : '保存修改'}
      submitDisabled={!creating && !dirty}
      onSubmit={onSubmit}
    >
      <ControlledTextField
        control={form.control}
        name="sku"
        label="SKU"
        required
        disabled={skuLocked}
        hint={
          skuLocked
            ? 'SKU 创建后不可修改：历史订单与外部对账都靠它认商品'
            : '只允许字母、数字与连字符，创建后不可修改'
        }
        ariaLabel="SKU"
        placeholder="如 credits-100"
        maxLength={40}
      />

      <ControlledTextField
        control={form.control}
        name="name"
        label="商品名称"
        required
        ariaLabel="商品名称"
        placeholder="如 100 积分包"
        maxLength={80}
      />

      <ControlledTextAreaField
        control={form.control}
        name="description"
        label="商品描述"
        ariaLabel="商品描述"
        rows={2}
        maxLength={500}
        placeholder="展示在结算页的补充说明，可留空"
      />

      <div className="grid grid-cols-2 gap-4">
        <ControlledSelectField
          control={form.control}
          name="currency"
          label="币种"
          hint="美元商品上架前必须有可用的美元收款渠道"
          ariaLabel="币种"
          options={CURRENCY_OPTIONS}
        />
        <ControlledTextField
          control={form.control}
          name="priceYuan"
          label={`售价（${currencySymbol(currency)}）`}
          hint="两位小数"
          required
          ariaLabel="售价"
          inputMode="decimal"
          placeholder="9.90"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="originalPriceYuan"
          label="划线价"
          hint="仅用于展示对比，不参与结算"
          ariaLabel="划线价"
          inputMode="decimal"
          placeholder="留空表示不展示"
        />
        <ControlledSelectField
          control={form.control}
          name="saleStrategy"
          label="上架策略"
          ariaLabel="上架策略"
          options={SALE_STRATEGY_OPTIONS}
        />
      </div>

      {saleStrategy === 'periodic' && (
        <div className="grid grid-cols-2 gap-4">
          <ControlledTextField
            control={form.control}
            name="periodDays"
            label="周期天数"
            hint="1–365 天"
            required
            ariaLabel="周期天数"
            inputMode="numeric"
            placeholder="30"
          />
          <ControlledTextField
            control={form.control}
            name="periodPurchaseLimit"
            label="周期内限购次数"
            hint="1–999 次"
            required
            ariaLabel="周期限购次数"
            inputMode="numeric"
            placeholder="1"
          />
        </div>
      )}

      {saleStrategy === 'inventory' && (
        <ControlledTextField
          control={form.control}
          name="stockTotal"
          label="库存总量"
          hint={`已售 ${product?.stockSold ?? 0} · 已占用 ${product?.stockReserved ?? 0}，总量不能小于两者之和`}
          required
          ariaLabel="库存总量"
          inputMode="numeric"
          placeholder="100"
        />
      )}

      {saleStrategy === 'timed' && (
        <div className="grid grid-cols-2 gap-4">
          <ControlledTextField
            control={form.control}
            name="saleStartAt"
            label="开售时间（北京时间）"
            required
            ariaLabel="开售时间"
            type="datetime-local"
          />
          <ControlledTextField
            control={form.control}
            name="saleEndAt"
            label="结束时间（北京时间）"
            required
            ariaLabel="结束时间"
            type="datetime-local"
          />
        </div>
      )}

      {saleStrategy !== 'unlimited' && (
        <p className="text-xs leading-5 text-muted-foreground">
          当前策略：{SALE_STRATEGY_LABELS[saleStrategy]}。切换回「不限量」会清空库存与售卖窗口。
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="credits"
          label="赠送积分"
          required
          ariaLabel="赠送积分"
          inputMode="numeric"
          placeholder="100"
        />
        <ControlledTextField
          control={form.control}
          name="creditsValidDays"
          label="积分有效期（天）"
          hint="0 表示永久有效，不参与到期回收"
          ariaLabel="积分有效期天数"
          inputMode="numeric"
          placeholder="0"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ControlledSelectField
          control={form.control}
          name="grantType"
          label="发放方式"
          hint={grantType === 'manual' ? '需运营在积分账本中手动发放' : undefined}
          ariaLabel="发放方式"
          options={GRANT_TYPE_OPTIONS}
        />
        <ControlledTextField
          control={form.control}
          name="sortOrder"
          label="排序权重"
          hint="数字越小越靠前，默认 100"
          ariaLabel="排序权重"
          inputMode="numeric"
          placeholder="100"
        />
      </div>
    </FormDrawer>
  );
}
