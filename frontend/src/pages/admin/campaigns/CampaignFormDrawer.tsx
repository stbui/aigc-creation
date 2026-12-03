import { useCallback, useMemo, useState } from 'react';
import {
  type AdminForm,
  CheckboxField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
  FormField,
  TextField,
} from './components';
import { useAdminResource, useCapabilities } from './hooks';
import { adminProductsApi } from './api';
import { EFFECTIVE_META, STATUS_OPTIONS, TYPE_OPTIONS, type FormState } from './constants';
import { inWindow } from './utils';
import type { AdminCampaign } from './types';

/**
 * 活动表单：payload 字段随类型切换，避免看到不相关的输入框。
 *
 * 编辑时额外展示派生状态 —— 人工状态是 `active` 但不在时间窗内时，
 * 保存成功也不会有任何曝光。
 */
export function CampaignFormDrawer({
  open,
  editing,
  form,
  dirty,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: AdminCampaign | null;
  form: AdminForm<FormState>;
  dirty: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const type = form.watch('type');
  const onlyNewUsers = form.watch('onlyNewUsers');
  const productId = form.watch('productId');
  const capabilityValue = form.watch('capabilityIds');
  const [productQuery, setProductQuery] = useState('');
  const [capabilityQuery, setCapabilityQuery] = useState('');
  const loadProducts = useCallback(() => adminProductsApi.list(), []);
  const products = useAdminResource(loadProducts);
  const { data: capabilities, loading: capabilitiesLoading, error: capabilitiesError } =
    useCapabilities();
  const visibleProducts = useMemo(() => {
    const query = productQuery.trim().toLowerCase();
    return (products.data ?? []).filter(
      (product) =>
        !query || `${product.name} ${product.sku} ${product.id}`.toLowerCase().includes(query),
    );
  }, [productQuery, products.data]);
  const derivative = editing
    ? (EFFECTIVE_META[editing.effective]?.label ?? editing.statusLabel)
    : '';
  const outsideWindow = editing ? editing.status === 'active' && !inWindow(editing) : false;
  const selectedCapabilityIds = useMemo(
    () => capabilityValue.split(',').map((id) => id.trim()).filter(Boolean),
    [capabilityValue],
  );
  const capabilityItems = useMemo(() => {
    const query = capabilityQuery.trim().toLowerCase();
    return (capabilities?.items ?? [])
      .filter((item) => !query || `${item.name} ${item.id}`.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  }, [capabilities, capabilityQuery]);
  const knownCapabilityIds = new Set((capabilities?.items ?? []).map((item) => item.id));
  const toggleCapability = (id: string, checked: boolean) => {
    const next = checked
      ? [...selectedCapabilityIds, id]
      : selectedCapabilityIds.filter((selectedId) => selectedId !== id);
    form.setValue('capabilityIds', next.join(', '), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={editing ? `编辑活动 · ${editing.name}` : '新建活动'}
      busy={busy}
      dirty={dirty}
      showDirtyState={false}
      submitLabel="保存"
      submitDisabled={Boolean(editing) && !dirty}
      onSubmit={onSubmit}
    >
      <ControlledTextField
        control={form.control}
        name="name"
        label="活动名称"
        required
        ariaLabel="活动名称"
        placeholder="如: 双十一大促"
        maxLength={60}
      />

      <ControlledSelectField
        control={form.control}
        name="type"
        label="类型"
        hint="类型决定 payload 字段，切换类型后原有的内容不会保留"
        ariaLabel="活动类型"
        options={TYPE_OPTIONS}
        onValueChange={(next, onChange) => onChange(next)}
      />

      {/* payload 字段随类型切换, 避免看到不相关的输入框 */}
      {type === 'limited_price' && (
        <>
          <FormField
            label="目标商品"
            required
            hint={productId ? '已选择商品；提交时使用商品 ID' : '选择活动期间使用的商品'}
            error={form.formState.errors.productId?.message as string | undefined}
          >
            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <TextField
                ariaLabel="搜索商品"
                placeholder="搜索商品名称、SKU 或 ID"
                value={productQuery}
                onChange={setProductQuery}
              />
              {products.loading && (
                <p className="text-[13px] text-muted-foreground">商品加载中…</p>
              )}
              {products.error && (
                <p className="text-[13px] text-destructive">商品加载失败：{products.error}</p>
              )}
              {!products.loading && !products.error && visibleProducts.length === 0 && (
                <p className="text-[13px] text-muted-foreground">没有匹配的商品。</p>
              )}
              <div className="flex max-h-48 flex-col gap-2 overflow-y-auto">
                {visibleProducts.map((product) => (
                  <CheckboxField
                    key={product.id}
                    ariaLabel={`选择商品 ${product.name}（${product.sku}）`}
                    label={
                      <span className="flex min-w-0 flex-col">
                        <span>{product.name}（{product.sku}）</span>
                        <span className="font-mono text-[12px] text-muted-foreground">{product.id}</span>
                      </span>
                    }
                    checked={productId === product.id}
                    onChange={(checked) =>
                      form.setValue('productId', checked ? product.id : '', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                ))}
              </div>
              {productId && !products.data?.some((product) => product.id === productId) && (
                <p className="text-[12px] text-amber-700">
                  已保留历史商品 ID：<span className="font-mono">{productId}</span>
                </p>
              )}
            </div>
          </FormField>
          <ControlledTextField
            control={form.control}
            name="priceCents"
            label="活动价（元）"
            required
            hint="表单内填元，入库换算成分"
            ariaLabel="活动价"
            inputMode="decimal"
            placeholder="9.90"
          />
        </>
      )}

      {type === 'limited_free' && (
        <FormField
          label="免费能力"
          required
          hint="选择活动期内免费的能力；保存时仍使用能力 ID 提交。"
          error={form.formState.errors.capabilityIds?.message as string | undefined}
        >
          <div className="flex flex-col gap-3 rounded-md border border-border p-3">
            <TextField
              ariaLabel="搜索能力"
              placeholder="按能力名称或 ID 搜索"
              value={capabilityQuery}
              onChange={setCapabilityQuery}
            />
            {capabilitiesLoading && (
              <p className="text-[13px] text-muted-foreground">正在加载能力清单…</p>
            )}
            {capabilitiesError && (
              <p className="text-[13px] text-destructive">能力清单加载失败：{capabilitiesError}</p>
            )}
            {!capabilitiesLoading && !capabilitiesError && capabilityItems.length === 0 && (
              <p className="text-[13px] text-muted-foreground">没有匹配的能力。</p>
            )}
            <div className="flex max-h-56 flex-col gap-2 overflow-y-auto">
              {capabilityItems.map((item) => (
                <CheckboxField
                  key={item.id}
                  ariaLabel={`选择能力 ${item.name}`}
                  checked={selectedCapabilityIds.includes(item.id)}
                  onChange={(checked) => toggleCapability(item.id, checked)}
                  label={
                    <span className="flex items-baseline gap-2">
                      <span>{item.name}</span>
                      <span className="font-mono text-[12px] text-muted-foreground">{item.id}</span>
                    </span>
                  }
                />
              ))}
            </div>
            {selectedCapabilityIds.some((id) => !knownCapabilityIds.has(id)) && (
              <p className="text-[12px] text-amber-700">
                已保留历史能力 ID：{selectedCapabilityIds.filter((id) => !knownCapabilityIds.has(id)).join('、')}
              </p>
            )}
          </div>
        </FormField>
      )}

      {type === 'popup' && (
        <>
          <ControlledTextField
            control={form.control}
            name="title"
            label="弹窗标题"
            required
            ariaLabel="弹窗标题"
            maxLength={60}
          />
          <ControlledTextAreaField
            control={form.control}
            name="body"
            label="正文"
            ariaLabel="弹窗正文"
            rows={3}
            maxLength={300}
            showCount
          />
          <div className="grid grid-cols-2 gap-4">
            <ControlledTextField
              control={form.control}
              name="ctaText"
              label="按钮文案"
              ariaLabel="按钮文案"
              maxLength={12}
            />
            <ControlledTextField
              control={form.control}
              name="ctaUrl"
              label="跳转地址"
              hint="仅支持站内相对路径"
              ariaLabel="跳转地址"
              placeholder="/workbench"
            />
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-4">
        <ControlledTextField
          control={form.control}
          name="startAt"
          label="开始时间"
          ariaLabel="开始时间"
          type="datetime-local"
        />
        <ControlledTextField
          control={form.control}
          name="endAt"
          label="结束时间"
          ariaLabel="结束时间"
          type="datetime-local"
        />
      </div>

      <div className="grid grid-cols-2 items-start gap-4">
        <ControlledSelectField
          control={form.control}
          name="status"
          label="状态"
          ariaLabel="状态"
          options={STATUS_OPTIONS}
        />
        <div className="pt-6">
          <ControlledSwitchField
            control={form.control}
            name="onlyNewUsers"
            label={onlyNewUsers ? '仅投放新用户' : '投放全站用户'}
            ariaLabel="仅投放新用户"
          />
        </div>
      </div>

      {editing && (
        <p className="text-[12px] leading-4 text-muted-foreground">
          当前派生状态：{derivative}
          {outsideWindow && '（不在时间窗内，实际不会曝光）'}
        </p>
      )}
    </FormDrawer>
  );
}
