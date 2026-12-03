/**
 * 系统设置的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 * 新增引用时在这里补一行 re-export。
 */

import { SETTING_SECTIONS } from './constants';
import type { AdminSettingValue, SettingItem, SettingSectionKey } from './types';

export { formatDateTime } from '~/admin-ui/components/admin';
export { UPLOAD_LIMITS_CHANGED_EVENT } from '../../../lib/api-settings';

export function displayValue(value: AdminSettingValue, type: SettingItem['type']): string {
  if (value === null) return '不限';
  if (type === 'boolean') return value ? '开启' : '关闭';
  return String(value);
}

/** 本页承载运行配置；OAuth、支付、退款、邮件等由各自工作台承载。 */
export function isSettingSectionKey(value: string): value is SettingSectionKey {
  return SETTING_SECTIONS.some((section) => section.key === value);
}

/** 保存确认里逐项给出的生效时机，按配置键前缀归属到对应业务。 */
export function effectForSetting(key: string): string {
  if (key.startsWith('system.')) return '保存后刷新页面生效；日期筛选、时间展示与导出统一使用该时区';
  if (key.startsWith('brand.')) return '保存后刷新 C 端页面生效；后台管理端不受影响';
  if (key.startsWith('generate.')) return '下一轮自动退回检查时生效（最长约 5 分钟）';
  if (key.startsWith('upload.')) return '下一次上传生效；已上传的图片不受影响';
  if (key.startsWith('backup.')) return '下一次备份检查时生效（最长约 10 分钟）';
  if (key.startsWith('oauth.')) return '保存后立即生效；登录页按已启用且配置完整的 provider 展示';
  return '保存后由对应业务在下次读取时生效';
}
