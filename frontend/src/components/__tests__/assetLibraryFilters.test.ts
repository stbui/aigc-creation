import { describe, expect, it } from 'vitest';

import type { Asset } from '../../types/api';
import { dateFilterRange, filterAssets, scopeAssets } from '../assetLibraryFilters';

function asset(over: Partial<Asset> & Pick<Asset, 'id' | 'createdAt'>): Asset {
  return {
    projectId: 'project-1',
    ownerId: 'user-1',
    kind: 'original',
    format: 'image/png',
    sizeBytes: 10,
    ...over,
  } as Asset;
}

function label(id?: string | null) {
  return id ?? '未关联用途';
}

/**
 * 素材库导入弹窗「近 7 天」（Item 88 C）。
 *
 * 旧实现把结束时刻也往前推 6 天，区间塌成「6 天前的单日」，窗口内永远筛不出
 * 刚上传的素材（弹窗里「近 7 天」恒为 0）。现在窗口是「今天往前 7 天（含今天）」。
 */
describe('dateFilterRange', () => {
  const now = new Date(2026, 11, 7, 15, 30); // 2026-12-07 15:30 本地时区

  it('近 7 天 = 今天往前 6 天 00:00 到今天 23:59:59.999', () => {
    const { from, to } = dateFilterRange('week', now);
    expect(from).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).getTime());
    expect(to).toBe(new Date(2026, 11, 7, 23, 59, 59, 999).getTime());
  });

  it('边界：6 天前 00:00 与今天 00:00 都包含，早 1ms 与明天 00:00 不包含', () => {
    const { from, to } = dateFilterRange('week', now);
    const at = (iso: string) => new Date(iso).getTime();
    expect(at('2026-12-01T00:00:00')).toBeGreaterThanOrEqual(from);
    expect(at('2026-12-07T00:00:00')).toBeGreaterThanOrEqual(from);
    expect(at('2026-12-07T00:00:00')).toBeLessThanOrEqual(to);
    expect(at('2026-11-30T23:59:59.999')).toBeLessThan(from);
    expect(at('2026-12-08T00:00:00')).toBeGreaterThan(to);
  });

  it('今天与昨天各覆盖单个完整自然日', () => {
    expect(dateFilterRange('today', now)).toEqual({
      from: new Date(2026, 11, 7, 0, 0, 0, 0).getTime(),
      to: new Date(2026, 11, 7, 23, 59, 59, 999).getTime(),
    });
    expect(dateFilterRange('yesterday', now)).toEqual({
      from: new Date(2026, 11, 6, 0, 0, 0, 0).getTime(),
      to: new Date(2026, 11, 6, 23, 59, 59, 999).getTime(),
    });
  });

  it('窗口内的素材能筛出来（不再恒为 0）', () => {
    const items = [
      asset({ id: 'inside', createdAt: new Date(2026, 11, 7, 9).toISOString() }),
      asset({ id: 'outside', createdAt: new Date(2026, 10, 30, 9).toISOString() }),
    ];
    const picked = filterAssets(
      items,
      { kind: 'all', capabilityFilter: 'all', dateFilter: 'week', keyword: '', now },
      label,
    );
    expect(picked.map((item) => item.id)).toEqual(['inside']);
  });
});

/**
 * 侧栏「用途分类」计数必须随来源 / 日期联动（Item 88 C 后半段）。
 */
describe('scopeAssets', () => {
  const now = new Date(2026, 11, 7, 15, 30);
  const items = [
    asset({
      id: 'gen-today',
      kind: 'generated',
      capability: 'main_image',
      createdAt: new Date(2026, 11, 7, 9).toISOString(),
    }),
    asset({
      id: 'orig-today',
      kind: 'original',
      createdAt: new Date(2026, 11, 7, 8).toISOString(),
    }),
    asset({
      id: 'gen-old',
      kind: 'generated',
      capability: 'detail_image',
      createdAt: new Date(2026, 10, 1, 9).toISOString(),
    }),
  ];

  it('按来源收窄', () => {
    expect(
      scopeAssets(items, { kind: 'generated', dateFilter: 'all' }).map((item) => item.id),
    ).toEqual(['gen-today', 'gen-old']);
  });

  it('按日期档位收窄，与来源叠加', () => {
    expect(
      scopeAssets(items, { kind: 'generated', dateFilter: 'week', now }).map((item) => item.id),
    ).toEqual(['gen-today']);
  });
});
