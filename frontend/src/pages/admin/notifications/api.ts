/**
 * 消息通知管理的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`notifications/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 * 广播、通道测试与模板是通知域自己的端点，在这里直接落到 `request`。
 */

import { request } from '../../../lib/api';
import type {
  BroadcastPayload,
  BroadcastResult,
  DeliveryChannelStatusMap,
  EmailTestResult,
  MessageTemplateItem,
} from './types';

export const adminNotificationsApi = {
  broadcast: (data: BroadcastPayload) =>
    request<BroadcastResult>('/admin/notifications/broadcast', {
      method: 'POST',
      body: data,
    }),

  testEmail: (to: string) =>
    request<EmailTestResult>('/admin/notifications/email/test', {
      method: 'POST',
      body: { to },
    }),

  testSms: (to: string) =>
    request<EmailTestResult>('/admin/notifications/sms/test', {
      method: 'POST',
      body: { to },
    }),

  templates: () => request<MessageTemplateItem[]>('/admin/notifications/templates'),

  /** 邮件 / 短信通道实际生效的实现（console = 不真实投递） */
  channels: () => request<DeliveryChannelStatusMap>('/admin/notifications/channels'),

  upsertTemplate: (data: {
    code: string;
    channel: 'inapp' | 'email' | 'sms';
    subject?: string;
    body: string;
    enabled?: boolean;
  }) =>
    request<MessageTemplateItem>('/admin/notifications/templates', {
      method: 'POST',
      body: data,
    }),
};
