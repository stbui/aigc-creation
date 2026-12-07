import { describe, expect, it } from 'vitest';

import { datePresetRange, libraryZipFilename } from '../utils';

/**
 * 素材库日期筛选（Item 88 B）。
 *
 * 之前 `/library` 只有「来源」「创作工具」两个 Select，日期仅作分组依据。
 * 现在档位与作品页同口径，由 `datePresetRange` 算出后端 `from` / `to`；
 * 后端 `assets.service.ts` 把日期展开为当天 00:00 与 23:59:59.999，所以这里
 * 只产出本地时区 `YYYY-MM-DD`，两端都含当天。
 */
describe('datePresetRange', () => {
  const now = new Date(2026, 11, 7, 15, 30); // 2026-12-07 15:30 本地时区

  it('全部日期不下发区间', () => {
    expect(datePresetRange('all', ['', ''], now)).toEqual({});
  });

  it('今天只下发当天，两端同一天', () => {
    expect(datePresetRange('today', ['', ''], now)).toEqual({
      from: '2026-12-07',
      to: '2026-12-07',
    });
  });

  it('昨天取前一个自然日，跨月正确', () => {
    expect(datePresetRange('yesterday', ['', ''], new Date(2026, 11, 1, 9))).toEqual({
      from: '2026-11-30',
      to: '2026-11-30',
    });
  });

  it('近 7 天是今天往前 6 天到今天，共 7 个自然日', () => {
    expect(datePresetRange('7d', ['', ''], now)).toEqual({
      from: '2026-12-01',
      to: '2026-12-07',
    });
  });

  it('自定义区间原样下发，空值剔除', () => {
    expect(datePresetRange('custom', ['2026-11-01', '2026-11-30'], now)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    expect(datePresetRange('custom', ['', ''], now)).toEqual({
      from: undefined,
      to: undefined,
    });
  });
});

describe('libraryZipFilename', () => {
  it('按本地时区生成 素材库-<YYYYMMDDHHmmss>.zip', () => {
    const now = new Date(2026, 11, 7, 9, 5, 3);
    expect(libraryZipFilename(now)).toBe('素材库-20261207090503.zip');
  });
});
