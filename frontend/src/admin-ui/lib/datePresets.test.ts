import { describe, expect, it } from 'vitest';

import {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
  dateValue,
} from './datePresets';

/**
 * 日期快捷筛选是 9 个列表页共用的唯一实现：档位文案、区间边界与「当前命中
 * 哪一档」的判定都在这里锁住，避免某个页面单独漂移。
 *
 * 取日按本地时区，所以 `now` 用本地构造，不用 `Date.UTC`。
 */
const now = new Date(2026, 11, 13, 9, 30, 0);

describe('DATE_PRESET_OPTIONS', () => {
  it('档位固定为全部 / 今天 / 昨天 / 近 7 天 / 近 30 天', () => {
    expect(DATE_PRESET_OPTIONS.map((option) => option.value)).toEqual([
      ALL_DATE_VALUE,
      'today',
      'yesterday',
      'last7',
      'last30',
    ]);
    expect(DATE_PRESET_OPTIONS[0].label).toBe('全部日期');
  });
});

describe('dateRangeForPreset', () => {
  it('今天与昨天都是单日区间', () => {
    expect(dateRangeForPreset('today', now)).toEqual({ from: '2026-12-13', to: '2026-12-13' });
    expect(dateRangeForPreset('yesterday', now)).toEqual({
      from: '2026-12-12',
      to: '2026-12-12',
    });
  });

  it('近 7 天含今天共 7 个自然日，近 30 天含今天共 30 个', () => {
    expect(dateRangeForPreset('last7', now)).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(dateRangeForPreset('last30', now)).toEqual({ from: '2026-11-14', to: '2026-12-13' });
  });

  it('「全部日期」与未知值返回 null，由调用方清空区间', () => {
    expect(dateRangeForPreset(ALL_DATE_VALUE, now)).toBeNull();
    expect(dateRangeForPreset('tomorrow', now)).toBeNull();
  });
});

describe('activeDatePreset', () => {
  it('空区间命中「全部日期」', () => {
    expect(activeDatePreset('', '')).toBe(ALL_DATE_VALUE);
  });

  it('区间与某个档位一致时回填该档位', () => {
    expect(activeDatePreset('2026-12-13', '2026-12-13', now)).toBe('today');
    expect(activeDatePreset('2026-12-07', '2026-12-13', now)).toBe('last7');
  });

  it('自定义区间不高亮任何档位', () => {
    expect(activeDatePreset('2026-01-01', '2026-01-31', now)).toBe('');
  });
});

describe('dateValue', () => {
  it('输出补零的 YYYY-MM-DD', () => {
    expect(dateValue(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
