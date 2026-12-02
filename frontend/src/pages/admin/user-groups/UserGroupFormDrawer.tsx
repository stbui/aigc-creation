import { Plus, Trash2 } from 'lucide-react';
import {
  ActionButton,
  type AdminForm,
  CheckboxField,
  ControlledNumberAsStringField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
  FormField,
  IconButton,
  Notice,
  TextField,
} from './components';
import { BADGE_STYLE_OPTIONS, type GroupDraft, type OverrideDraft } from './constants';
import type { ChannelOrderItemView, UserGroupView } from './types';

/**
 * 分组表单抽屉（新建 / 编辑共用）：基础信息、价格、可见渠道、按模型覆盖。
 *
 * 编码与默认分组的关键约束（不可改码、不可删除）在这里直接禁用控件，
 * 真正的校验仍在后端。校验在 `groupFormSchema`，本组件只描述字段布局；
 * 可见渠道与模型覆盖是结构化数组，由页面 hook 用 `form.setValue` 维护。
 */
export function UserGroupFormDrawer({
  open,
  editing,
  form,
  busy,
  dirty,
  writable,
  channels,
  onToggleChannel,
  onAddOverride,
  onUpdateOverride,
  onRemoveOverride,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: UserGroupView | null;
  form: AdminForm<GroupDraft>;
  busy: boolean;
  dirty: boolean;
  writable: boolean;
  channels: ChannelOrderItemView[];
  onToggleChannel: (channelId: string) => void;
  onAddOverride: () => void;
  onUpdateOverride: (index: number, patch: Partial<OverrideDraft>) => void;
  onRemoveOverride: (index: number) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const allChannels = form.watch('allChannels');
  const channelIds = form.watch('channelIds');
  const overrides = form.watch('overrides');

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `编辑分组 · ${editing.name}` : '新建用户分组'}
      description={editing ? '编码创建后不可修改' : '编码用于会员套餐映射'}
      busy={busy}
      dirty={dirty}
      submitLabel={editing ? '保存修改' : '创建'}
      submitDisabled={!writable}
      onSubmit={onSubmit}
    >
      <div className="grid grid-cols-3 gap-3">
        <ControlledTextField
          control={form.control}
          name="code"
          label="编码"
          hint={editing ? '不可修改' : '小写字母 / 数字 / _ / -'}
          disabled={Boolean(editing?.isDefault)}
          ariaLabel="分组编码"
          placeholder="default"
          maxLength={40}
        />
        <ControlledTextField
          control={form.control}
          name="name"
          label="名称"
          required
          ariaLabel="分组名称"
          placeholder="普通用户"
          maxLength={40}
        />
        <ControlledNumberAsStringField
          control={form.control}
          name="sortOrder"
          label="排序值"
          ariaLabel="排序值"
          min={0}
        />
      </div>

      <ControlledTextAreaField
        control={form.control}
        name="description"
        label="描述"
        ariaLabel="分组描述"
        rows={2}
        maxLength={200}
      />

      <div className="grid grid-cols-2 gap-3">
        <ControlledTextField
          control={form.control}
          name="badgeLabel"
          label="徽标文字"
          hint="用户侧展示，如「VIP」"
          ariaLabel="徽标文字"
          placeholder="VIP"
          maxLength={16}
        />
        <ControlledSelectField
          control={form.control}
          name="badgeStyle"
          label="徽标样式"
          ariaLabel="徽标样式"
          options={BADGE_STYLE_OPTIONS}
        />
      </div>

      <div className="rounded-lg border border-border p-3">
        <div className="mb-2 text-xs font-semibold text-foreground">价格</div>
        <div className="grid grid-cols-3 gap-3">
          <ControlledTextField
            control={form.control}
            name="ratioPercent"
            label="倍率（%）"
            hint="100 = 原价；50 = 五折"
            required
            ariaLabel="倍率"
            inputMode="numeric"
          />
          <ControlledTextField
            control={form.control}
            name="pointsPerUsd"
            label="1 USD = 积分"
            ariaLabel="美元点数汇率"
            inputMode="decimal"
          />
          <ControlledTextField
            control={form.control}
            name="pointsPerCny"
            label="1 CNY = 积分"
            ariaLabel="人民币点数汇率"
            inputMode="decimal"
          />
        </div>
      </div>

      <div className="rounded-lg border border-border p-3">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-foreground">可见渠道</div>
            <div className="text-[12px] text-muted-foreground">
              不在可见范围内的渠道，其模型不会出现在该分组的目录里
            </div>
          </div>
          <ControlledSwitchField
            control={form.control}
            name="allChannels"
            label="全部渠道"
            ariaLabel="全部渠道可见"
            className="shrink-0"
          />
        </div>
        {!allChannels && (
          <FormField label="选择可见渠道" error={form.formState.errors.channelIds?.message}>
            <div className="grid grid-cols-2 gap-2">
              {channels.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">尚无渠道可勾选</p>
              ) : (
                channels.map((channel) => (
                  <CheckboxField
                    key={channel.id}
                    checked={channelIds.includes(channel.id)}
                    label={channel.name}
                    onChange={() => onToggleChannel(channel.id)}
                  />
                ))
              )}
            </div>
          </FormField>
        )}
      </div>

      <div className="rounded-lg border border-border p-3">
        <div className="mb-2 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-foreground">按模型覆盖</div>
            <div className="text-[12px] text-muted-foreground">
              按前台模型编码覆盖倍率与汇率；未命中时用分组默认值
            </div>
          </div>
          <ActionButton
            variant="secondary"
            size="xs"
            icon={Plus}
            disabled={!writable}
            onClick={onAddOverride}
          >
            添加覆盖
          </ActionButton>
        </div>
        {overrides.length === 0 ? (
          <p className="py-2 text-center text-[12px] text-muted-foreground">没有覆盖项</p>
        ) : (
          <div className="flex flex-col gap-2">
            {overrides.map((item, index) => (
              <div key={index} className="grid grid-cols-[1fr_70px_90px_90px_32px] items-end gap-2">
                <TextField
                  ariaLabel="模型编码"
                  value={item.modelKey}
                  onChange={(value) => onUpdateOverride(index, { modelKey: value })}
                  placeholder="ecom-image-pro"
                />
                <TextField
                  ariaLabel="覆盖倍率"
                  inputMode="numeric"
                  value={item.ratioPercent}
                  onChange={(value) => onUpdateOverride(index, { ratioPercent: value })}
                />
                <TextField
                  ariaLabel="覆盖美元汇率"
                  inputMode="decimal"
                  value={item.pointsPerUsd}
                  onChange={(value) => onUpdateOverride(index, { pointsPerUsd: value })}
                />
                <TextField
                  ariaLabel="覆盖人民币汇率"
                  inputMode="decimal"
                  value={item.pointsPerCny}
                  onChange={(value) => onUpdateOverride(index, { pointsPerCny: value })}
                />
                <IconButton
                  icon={Trash2}
                  label="删除覆盖"
                  size="xs"
                  onClick={() => onRemoveOverride(index)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {editing?.isDefault && (
        <Notice tone="info" title="默认分组">
          没有有效会员的用户都会落在默认分组；它的编码不可修改，也不允许删除。
        </Notice>
      )}
    </FormDrawer>
  );
}
