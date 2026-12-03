/**
 * 优惠券表单弹窗（新建 / 编辑共用）。
 *
 * 一个抽屉承载两种模式：`creating` 决定券码是否可填、标题与提交文案。表单
 * 状态、校验与提交由 `useCouponForm`（react-hook-form + zod）持有；本组件
 * 只描述字段布局。
 *
 * 编辑态无改动时禁用保存：成功 toast 会让人误以为改了什么。券码在编辑态
 * 不渲染 —— 改券码等于让用户手里已发放的券集体失效。
 */

import {
  ActionButton,
  CheckboxField,
  DialogClose,
  DateRangeField,
  FormField,
  ModalDialog,
  RadioGroup,
  RadioGroupItem,
  type AdminForm,
  ControlledSelectField,
  ControlledTextField,
  TextField,
} from './components';
import { adminProductsApi } from './api';
import { useAdminResource, useDiscardConfirm } from './hooks';
import { useCallback, useId, useMemo, useState } from 'react';
import { SCOPE_OPTIONS, STATUS_OPTIONS, TYPE_OPTIONS, type FormState } from './constants';
import { generateCouponCode } from './utils';

export function CouponFormDrawer({
  open,
  form,
  creating,
  busy,
  dirty,
  onClose,
  onSubmit,
}: {
  open: boolean;
  form: AdminForm<FormState>;
  creating: boolean;
  busy: boolean;
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const type = form.watch('type');
  const scope = form.watch('scope');
  const productIds = form.watch('productIds');
  const validFrom = form.watch('validFrom');
  const validTo = form.watch('validTo');
  const [productQuery, setProductQuery] = useState('');

  const loadProducts = useCallback(() => adminProductsApi.list(), []);
  const products = useAdminResource(loadProducts);
  const visibleProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    if (!query) return products.data ?? [];
    return (products.data ?? []).filter(
      (product) =>
        product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query),
    );
  }, [productQuery, products.data]);

  const dateRange = {
    from: validFrom.slice(0, 10),
    to: validTo.slice(0, 10),
  };

  const formId = useId();
  const confirmClose = useDiscardConfirm(dirty && !busy, onClose);
  return (
    <ModalDialog
      open={open}
      onOpenChange={(next) => !next && confirmClose()}
      size="lg"
      title={creating ? '新建优惠券' : '编辑优惠券'}
      footer={
        <>
          <DialogClose asChild>
            <ActionButton variant="secondary" disabled={busy}>
              取消
            </ActionButton>
          </DialogClose>
          <ActionButton type="submit" form={formId} disabled={busy || (!creating && !dirty)}>
            {busy ? '保存中…' : creating ? '创建' : '保存'}
          </ActionButton>
        </>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && (creating || dirty)) onSubmit();
        }}
      >
        {creating && (
          <FormField
            label="券码"
            required
            hint="用户手动输入此码，创建后不可修改"
            error={form.formState.errors.code?.message}
          >
            <div className="flex items-center gap-2">
              <TextField
                ariaLabel="券码"
                value={form.watch('code')}
                onChange={(value) =>
                  form.setValue('code', value.toUpperCase(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className="min-w-0 flex-1"
                placeholder="4~24 位大写字母或数字"
                maxLength={24}
              />
              <ActionButton
                type="button"
                variant="secondary"
                className="shrink-0"
                onClick={() =>
                  form.setValue('code', generateCouponCode(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                自动生成
              </ActionButton>
            </div>
          </FormField>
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
            onValueChange={(next, onChange) => {
              onChange(next);
              if (next !== 'product') {
                form.setValue('productIds', [], { shouldDirty: true, shouldValidate: true });
              }
            }}
          />
        </div>

        {scope === 'product' && (
          <FormField
            label="指定商品"
            required
            error={form.formState.errors.productIds?.message}
            hint={`已选择 ${productIds.length} 个商品`}
          >
            <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <TextField
                ariaLabel="搜索商品"
                placeholder="搜索商品名称或 SKU"
                value={productQuery}
                onChange={setProductQuery}
              />
              {products.loading && <p className="text-[13px] text-muted-foreground">商品加载中…</p>}
              {products.error && (
                <p className="text-[13px] text-destructive">商品加载失败：{products.error}</p>
              )}
              {!products.loading && !products.error && visibleProducts.length === 0 && (
                <p className="text-[13px] text-muted-foreground">没有匹配的商品</p>
              )}
              <div className="flex max-h-48 flex-col gap-2 overflow-y-auto">
                {visibleProducts.map((product) => (
                  <CheckboxField
                    key={product.id}
                    ariaLabel={`${product.name}（${product.sku}）`}
                    label={`${product.name}（${product.sku}）`}
                    checked={productIds.includes(product.id)}
                    onChange={(checked) => {
                      const next = checked
                        ? [...productIds, product.id]
                        : productIds.filter((id) => id !== product.id);
                      form.setValue('productIds', next, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                  />
                ))}
              </div>
            </div>
          </FormField>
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

        <FormField
          label="有效期"
          error={form.formState.errors.validFrom?.message ?? form.formState.errors.validTo?.message}
        >
          <DateRangeField
            className="w-full"
            ariaLabel="选择优惠券有效期"
            from={dateRange.from}
            to={dateRange.to}
            onChange={({ from, to }) => {
              form.setValue('validFrom', from ? `${from}T00:00` : '', {
                shouldDirty: true,
                shouldValidate: true,
              });
              form.setValue('validTo', to ? `${to}T23:59` : '', {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          />
        </FormField>

        <FormField
          label="状态"
          hint="过期、未开始、售罄由时间与库存派生，列表里优先展示派生结果"
          error={form.formState.errors.status?.message}
        >
          <RadioGroup
            value={form.watch('status')}
            onValueChange={(value) =>
              form.setValue('status', value as FormState['status'], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            aria-label="状态"
            className="flex gap-5"
          >
            {STATUS_OPTIONS.map((option) => (
              <label key={option.value} className="flex items-center gap-2 text-sm text-ink-mid">
                <RadioGroupItem value={option.value} aria-label={option.label} />
                {option.label}
              </label>
            ))}
          </RadioGroup>
        </FormField>
      </form>
    </ModalDialog>
  );
}
