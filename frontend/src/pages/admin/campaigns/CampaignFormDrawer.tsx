import {
  type AdminForm,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
} from './components';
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
  const derivative = editing
    ? (EFFECTIVE_META[editing.effective]?.label ?? editing.statusLabel)
    : '';
  const outsideWindow = editing ? editing.status === 'active' && !inWindow(editing) : false;

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={editing ? `编辑活动 · ${editing.name}` : '新建活动'}
      busy={busy}
      dirty={dirty}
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
          <ControlledTextField
            control={form.control}
            name="productId"
            label="目标商品 ID"
            required
            ariaLabel="目标商品 ID"
            placeholder="商品 ID"
          />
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
        <ControlledTextField
          control={form.control}
          name="capabilityIds"
          label="能力 ID（逗号分隔）"
          required
          hint="这些能力在活动期内免费使用"
          ariaLabel="能力 ID"
          placeholder="main_image, detail_image"
        />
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
