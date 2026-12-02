import type {
  AdminSettingValue,
  AdminSettings,
  DeliveryChannelStatus,
  EmailTestResult,
} from '../../../types/api';

export type SmsSettingItem = AdminSettings['groups'][number]['items'][number];
export type SmsProvider = 'console' | 'http' | 'aliyun';
export type SmsStatus = DeliveryChannelStatus;
export type SmsTestResult = EmailTestResult;
export type { AdminSettingValue, AdminSettings };
