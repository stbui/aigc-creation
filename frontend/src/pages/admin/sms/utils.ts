import { SMS_KEYS } from './constants';
import type { AdminSettings, SmsProvider, SmsSettingItem } from './types';

export function smsSettingItems(settings: AdminSettings | null): SmsSettingItem[] {
  return settings?.groups.find((group) => group.key === 'sms')?.items ?? [];
}

export function isSmsProvider(value: unknown): value is SmsProvider {
  return value === 'console' || value === 'http' || value === 'aliyun';
}

export function settingText(value: unknown): string {
  return String(value ?? '').trim();
}

export function providerFrom(value: unknown): SmsProvider {
  return isSmsProvider(value) ? value : 'console';
}

export function providerReady(
  provider: SmsProvider,
  valueFor: (key: string) => unknown,
  configuredFor: (key: string) => boolean,
): { ready: boolean; message: string } {
  if (provider === 'console') return { ready: true, message: '本地记录模式，不会实际发送短信' };
  if (provider === 'http') {
    const ready = Boolean(settingText(valueFor(SMS_KEYS.apiUrl)));
    return { ready, message: ready ? '短信接口地址已填写' : '请填写短信接口地址' };
  }
  const missing = [
    !configuredFor(SMS_KEYS.aliyunAccessKeyId) && 'AccessKey ID',
    !configuredFor(SMS_KEYS.aliyunAccessKeySecret) && 'AccessKey Secret',
    !settingText(valueFor(SMS_KEYS.aliyunTemplateCode)) && '模板号',
  ].filter(Boolean) as string[];
  return {
    ready: missing.length === 0,
    message: missing.length === 0 ? '阿里云短信配置完整' : `还缺少：${missing.join('、')}`,
  };
}
