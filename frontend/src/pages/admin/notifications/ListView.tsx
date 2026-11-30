import { AdminDataTable, Panel, StaleError } from './components';
import { templateColumns } from './columns';
import { BUILTIN_CODES } from './constants';
import type { MessageTemplateItem } from '../../../types/api';

interface ListViewProps {
  templates: MessageTemplateItem[];
  loading: boolean;
  error: string | null;
  writable: boolean;
  onRetry: () => void;
  onCreate: () => void;
}

/**
 * 消息模板列表（scheme 视图 `ListView`）。
 *
 * 模板总量小（内置 5 条 + 运营自建），后端一次全量返回，因此不做分页：分页器
 * 只会在「只有一页」时占掉一整行。取数在 `useList`，行内编辑由页面 `useTemplateForm`
 * 的 `openCreate`/`openEdit` 驱动。
 */
export function ListView({ templates, loading, error, writable, onRetry, onCreate }: ListViewProps) {
  return (
    <Panel
      title="消息模板"
      note="同一业务事件可分别维护站内消息与邮件模板；模板未配置或已停用时，系统将使用内置文案。"
    >
      {error && templates.length > 0 && <StaleError error={error} onRetry={onRetry} />}
      <AdminDataTable<MessageTemplateItem>
        rows={templates}
        columns={templateColumns(writable, onCreate)}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        minWidth={860}
        emptyText="暂无消息模板。系统将优先使用已启用模板；模板缺失时自动使用内置文案。"
      />
      <p className="mt-3 text-[12px] leading-4 text-muted-foreground">
        变量用 <code className="font-mono">{'{name}'}</code> 占位，仅替换通知调用方传入的字段。当前业务编码：
        {BUILTIN_CODES.map((c) => ` ${c.code}`).join('、')}。模板按“编码 + 通道”独立生效；
        注册验证码与找回密码属于安全邮件，请在“邮箱配置 → 邮件模板”中维护。
      </p>
    </Panel>
  );
}