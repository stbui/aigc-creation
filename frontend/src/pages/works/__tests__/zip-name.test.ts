import { describe, expect, it } from 'vitest';

import { worksZipFilename } from '../utils';

describe('worksZipFilename', () => {
  it('按本地时区生成 我的作品-<YYYYMMDDHHmmss>.zip', () => {
    expect(worksZipFilename(new Date(2026, 11, 7, 9, 5, 3))).toBe('我的作品-20261207090503.zip');
  });
});
