import {
  type AdminForm,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
} from './components';
import { BUILTIN_CODES, CHANNEL_LABEL, CHANNEL_OPTIONS, type TemplateForm } from './constants';
import type { MessageTemplateItem } from '../../../types/api';

/**
 * 新建 / 编辑消息模板抽屉。
 *
 * 编码与通道绑定业务事件，建好后禁用不让改；正文留 6 行，长文案不把操作区挤走。
 * 表单状态与校验由 react-hook-form 持有，本组件只负责渲染；未保存修改的关闭
 * 确认由 `FormDrawer` 统一处理。
 */
export function TemplateDrawer({
  open,
  editing,
  form,
  dirty,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: MessageTemplateItem | null;
  form: AdminForm<TemplateForm>;
  dirty: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const codeLocked = Boolean(editing);
  const channelLocked = Boolean(editing);

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={editing ? `编辑模板 ${editing.code}` : '新建消息模板'}
      busy={saving}
      dirty={dirty}
      onSubmit={onSubmit}
    >
      <ControlledTextField
        control={form.control}
        name="code"
        label="模板编码"
        required
        disabled={codeLocked}
        hint={`编码与业务事件绑定，建好后不要改。可用编码：${BUILTIN_CODES.map((c) => c.code).join('、')}`}
        ariaLabel="模板编码"
        className="w-[240px]"
        maxLength={60}
        placeholder="如 task_failed"
      />

      <ControlledSelectField
        control={form.control}
        name="channel"
        label="通道"
        ariaLabel="通道"
        className="w-[200px]"
        options={CHANNEL_OPTIONS}
        disabled={channelLocked}
      />

      <ControlledTextField
        control={form.control}
        name="subject"
        label="标题"
        ariaLabel="模板标题"
        maxLength={120}
      />

      <ControlledTextAreaField
        control={form.control}
        name="body"
        label="正文"
        required
        ariaLabel="模板正文"
        rows={6}
        maxLength={2000}
        hint={`变量占位：${BUILTIN_CODES.map((c) => `${c.code} → ${c.hint}`).join('；')}。未提供的变量原样保留，便于发现漏传。`}
      />

      {editing ? (
        <ControlledSwitchField
          control={form.control}
          name="enabled"
          label="启用"
          ariaLabel="启用"
          hint={`启用中：${CHANNEL_LABEL[editing.channel] ?? editing.channel}通知会优先使用本模板的文案；停用后系统将使用同通道其它模板或内置文案。`}
        />
      ) : (
        <ControlledSwitchField
          control={form.control}
          name="enabled"
          label="启用"
          ariaLabel="启用"
          hint="启用后该通道的通知优先使用本模板的文案；停用则使用同通道其它模板或内置文案。"
        />
      )}
    </FormDrawer>
  );
}
