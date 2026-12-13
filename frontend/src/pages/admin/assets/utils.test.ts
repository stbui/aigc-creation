import { describe, expect, it } from 'vitest';

import { fmtBytes } from './utils';

describe('fmtBytes', () => {
  it('formats asset file sizes for the admin grid', () => {
    expect(fmtBytes(512)).toBe('512 B');
    expect(fmtBytes(2048)).toBe('2.0 KB');
    expect(fmtBytes(2 * 1024 * 1024)).toBe('2.0 MB');
  });
});
