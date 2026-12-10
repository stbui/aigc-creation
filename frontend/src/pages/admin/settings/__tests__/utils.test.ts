import { describe, expect, it } from 'vitest';

import type { AdminSettingGroup, SettingItem } from '../types';
import {
  effectForSetting,
  matchesQuery,
  sectionStatsFor,
  settingGroupsFor,
  totalStats,
} from '../utils';

function item(overrides: Partial<SettingItem> & Pick<SettingItem, 'key' | 'label'>): SettingItem {
  return {
    description: '',
    type: 'string',
    value: '',
    default: '',
    group: overrides.key.split('.')[0] ?? '',
    overridden: false,
    updatedBy: null,
    updatedAt: null,
    ...overrides,
  } as SettingItem;
}

function group(key: string, items: SettingItem[]): AdminSettingGroup {
  return { key, label: key, items };
}

const groups: AdminSettingGroup[] = [
  group('upload', [
    item({ key: 'upload.maxSizeMb', label: '单张图片大小上限', type: 'number', value: 10, overridden: true }),
    item({
      key: 'asset.thumbnailEnabled',
      label: '启用素材缩略图',
      type: 'boolean',
      value: false,
      group: 'upload',
    }),
  ]),
  group('brand', [item({ key: 'brand.name', label: '产品品牌' })]),
  group('payment', [item({ key: 'payment.enabled', label: '启用支付', group: 'payment' })]),
];

describe('settingGroupsFor', () => {
  it('按配置项自身 group 归类，不因 key 前缀漏掉上传配置', () => {
    const views = settingGroupsFor(groups);
    const upload = views.find((view) => view.section.key === 'upload');

    expect(upload?.items.map((entry) => entry.key)).toEqual([
      'upload.maxSizeMb',
      'asset.thumbnailEnabled',
    ]);
  });

  it('只渲染本页声明的分区，支付等独立工作台配置不进入设置页', () => {
    const views = settingGroupsFor(groups);

    expect(views.map((view) => view.section.key)).toEqual(['brand', 'upload']);
  });

  it('检索支持中文说明、英文键名与分区关键词', () => {
    const item = groups[0].items[1];

    expect(matchesQuery(item, '缩略图')).toBe(true);
    expect(matchesQuery(item, 'asset.thumbnail')).toBe(true);
    expect(matchesQuery(item, '上传')).toBe(true);
    expect(matchesQuery(item, '支付')).toBe(false);
  });

  it('多关键词需同时命中', () => {
    const item = groups[0].items[0];

    expect(matchesQuery(item, '图片 大小')).toBe(true);
    expect(matchesQuery(item, '图片 支付')).toBe(false);
  });
});

describe('sectionStatsFor', () => {
  it('统计总数、自定义数与待保存数，dry-dirty 按实际 key 计入分区', () => {
    const stats = sectionStatsFor(groups, ['asset.thumbnailEnabled', 'brand.name']);

    expect(stats.upload).toEqual({ total: 2, overridden: 1, dirty: 1 });
    expect(stats.brand).toEqual({ total: 1, overridden: 0, dirty: 1 });
    expect(stats.backup).toEqual({ total: 0, overridden: 0, dirty: 0 });

    expect(totalStats(stats)).toEqual({ total: 3, overridden: 1, dirty: 2 });
  });
});

describe('effectForSetting', () => {
  it('asset 前缀与 upload 使用同一生效说明', () => {
    expect(effectForSetting('asset.thumbnailEnabled')).toBe(
      effectForSetting('upload.maxSizeMb'),
    );
  });
});
