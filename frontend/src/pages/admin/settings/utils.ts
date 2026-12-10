/**
 * 系统设置的纯函数与外部工具入口。
 */

import { SETTINGS_SECTIONS } from './constants';
import type {
  AdminSettingGroup,
  AdminSettingValue,
  SectionStatsMap,
  SettingGroupView,
  SettingItem,
  SettingSectionKey,
  SettingsSectionMeta,
} from './types';

export { formatDateTime } from '~/admin-ui/components/admin';
export { UPLOAD_LIMITS_CHANGED_EVENT } from '../../../lib/api-settings';

const SECTION_BY_KEY = new Map(
  SETTINGS_SECTIONS.map((section) => [section.key, section]),
);

export function sectionFor(key: string): SettingsSectionMeta | undefined {
  return SECTION_BY_KEY.get(key as SettingSectionKey);
}

/** 本页承载运行配置；OAuth、支付、退款、邮件等由各自工作台承载。 */
export function isSettingSectionKey(value: string): value is SettingSectionKey {
  return SECTION_BY_KEY.has(value as SettingSectionKey);
}

export function displayValue(value: AdminSettingValue, type: SettingItem['type']): string {
  if (value === null) return '不限';
  if (type === 'boolean') return value ? '开启' : '关闭';
  return String(value);
}

/** 保存确认里逐项给出的生效时机。 */
export function effectForSetting(key: string): string {
  if (key.startsWith('system.')) return '保存后刷新页面生效；日期筛选、时间展示与导出统一使用该时区';
  if (key.startsWith('brand.')) return '保存后刷新 C 端页面生效；后台管理端不受影响';
  if (key.startsWith('generate.')) return '下一轮自动退回检查时生效（最长约 5 分钟）';
  if (key.startsWith('upload.') || key.startsWith('asset.'))
    return '下一次上传生效；已上传的图片不受影响';
  if (key.startsWith('backup.')) return '下一次备份检查时生效（最长约 10 分钟）';
  if (key.startsWith('model.')) return '保存后由模型运行时在下次读取时生效';
  return '保存后由对应业务在下次读取时生效';
}

/**
 * 按配置项自身声明的 `group` 归类，而不是按 key 前缀。
 *
 * 少数配置项的 key 前缀与分组不同（例如 `asset.thumbnailEnabled` 属于上传配置），
 * 只用前缀会把它们漏掉。`group` 不可识别时再回退到 key 前缀。
 */
function sectionKeyForItem(item: SettingItem): SettingSectionKey | undefined {
  if (isSettingSectionKey(item.group)) return item.group;
  const prefix = item.key.split('.')[0] ?? '';
  return isSettingSectionKey(prefix) ? prefix : undefined;
}

export function matchesQuery(item: SettingItem, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  const section = sectionKeyForItem(item);
  const extra = section ? SECTION_BY_KEY.get(section)?.keywords ?? [] : [];
  const haystack = [item.label, item.description, item.key, ...extra]
    .join(' ')
    .toLowerCase();
  return query.split(/\s+/).every((token) => haystack.includes(token));
}

/** 把接口返回的分组整理成本页的分区 → 配置项视图，并可叠加检索。 */
export function settingGroupsFor(
  groups: AdminSettingGroup[],
  query = '',
): SettingGroupView[] {
  const buckets = new Map<SettingSectionKey, SettingItem[]>();
  for (const group of groups) {
    for (const item of group.items) {
      const key = sectionKeyForItem(item);
      if (!key) continue;
      const bucket = buckets.get(key) ?? [];
      bucket.push(item);
      buckets.set(key, bucket);
    }
  }

  return SETTINGS_SECTIONS.flatMap((section) => {
    const items = (buckets.get(section.key) ?? []).filter((item) =>
      matchesQuery(item, query),
    );
    if (items.length === 0) return [];
    return [{ section, items }];
  });
}

/** 导航与概览共用的分区计数。dirty 由 `changedKeys` 计算，支持任意 key 前缀。 */
export function sectionStatsFor(
  groups: AdminSettingGroup[],
  changedKeys: readonly string[],
): SectionStatsMap {
  const dirty = new Set(changedKeys);
  const stats = {} as SectionStatsMap;
  for (const section of SETTINGS_SECTIONS) {
    stats[section.key] = { total: 0, overridden: 0, dirty: 0 };
  }
  for (const group of groups) {
    for (const item of group.items) {
      const key = sectionKeyForItem(item);
      if (!key) continue;
      const bucket = stats[key];
      bucket.total += 1;
      if (item.overridden) bucket.overridden += 1;
      if (dirty.has(item.key)) bucket.dirty += 1;
    }
  }
  return stats;
}

export function totalStats(stats: SectionStatsMap) {
  return Object.values(stats).reduce(
    (acc, section) => ({
      total: acc.total + section.total,
      overridden: acc.overridden + section.overridden,
      dirty: acc.dirty + section.dirty,
    }),
    { total: 0, overridden: 0, dirty: 0 },
  );
}
