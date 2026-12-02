import type { AdminSettingValue, OAuthSettingItem } from './types';

export function displayValue(value: AdminSettingValue, type: OAuthSettingItem['type']) {
  if (type === 'boolean') return value ? '开启' : '关闭';
  return String(value ?? '');
}

export function providerKey(item: OAuthSettingItem) {
  return item.key.split('.')[1] ?? '';
}
