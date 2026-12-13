/**
 * 消息模板的本地常量、表单结构与校验。
 *
 * 模板按「编码 + 通道」独立生效：编码与通道绑定业务事件，建好后不可改（编辑态
 * 由抽屉禁用），因此它们的校验只在新建时真正起作用；修改正文 / 标题 / 启用态
 * 走同一张表。
 */

import { z } from 'zod';

/** 本页缓存的键根：模板列表、通道状态与广播结果都挂在它下面按需失效。 */
export const NOTIFICATIONS_QUERY_KEY = 'admin-notifications';

export const CHANNEL_LABEL: Record<string, string> = {
  inapp: '站内消息',
  email: '邮件',
  sms: '短信',
};

export const CHANNEL_OPTIONS = Object.entries(CHANNEL_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export const BUILTIN_CODES = [
  { code: 'welcome', hint: '注册欢迎（昵称）' },
  { code: 'payment_success', hint: '支付成功（订单号 / 金额 / 积分）' },
  { code: 'credit_granted', hint: '积分到账（积分）' },
  { code: 'task_failed', hint: '任务失败（生成类型 / 原因）' },
  { code: 'membership_expired', hint: '会员到期（到期日）' },
  { code: 'ticket_reply', hint: '工单回复（工单号）' },
  { code: 'broadcast', hint: '活动广播（标题 / 正文）' },
];

/** 模板表单：编码 / 通道 / 标题 / 正文 / 启用。 */
export const TEMPLATE_CHANNELS = ['inapp', 'email', 'sms'] as const;

export const templateFormSchema = z.object({
  code: z.string().trim().min(1, '请填写模板编码').max(60, '模板编码最多 60 个字符'),
  channel: z.enum(TEMPLATE_CHANNELS),
  subject: z.string().max(120, '标题最多 120 个字符'),
  body: z.string().trim().min(1, '模板正文不能为空').max(2000, '正文最多 2000 个字符'),
  enabled: z.boolean(),
});

export type TemplateForm = z.infer<typeof templateFormSchema>;
