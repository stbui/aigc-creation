import { describe, expect, it } from 'vitest';

import { shanghaiDateStamp, shanghaiParts } from '../shanghaiTime';

/**
 * 东八区取日只在这里锁一次：下载文件名、列表日期与后台格式化都从
 * `shanghaiParts` 派生，UTC 与本地时区都不能影响结果。
 */
describe('shanghaiParts', () => {
  it('UTC 日界之后的时刻算到东八区的次日', () => {
    expect(shanghaiParts('2026-11-03T16:00:00Z')).toEqual([
      '2026',
      '11',
      '04',
      '00',
      '00',
      '00',
    ]);
  });

  it('无法解析的输入返回 null', () => {
    expect(shanghaiParts('not-a-date')).toBeNull();
  });
});

describe('shanghaiDateStamp', () => {
  it('取东八区日期，而不是 UTC 日期', () => {
    // UTC 仍是 11-03，北京时间已过零点
    expect(shanghaiDateStamp(new Date('2026-11-03T16:30:00Z'))).toBe('2026-11-04');
  });

  it('UTC 当天的白天与东八区同日', () => {
    expect(shanghaiDateStamp(new Date('2026-11-03T02:00:00Z'))).toBe('2026-11-03');
  });
});
