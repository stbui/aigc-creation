import { describe, expect, it } from 'vitest';

import { ICMP_FRAME } from '../imageCompareClasses';

describe('ImageCompare transparent preview', () => {
  it('uses the checkerboard presentation background instead of an opaque surface', () => {
    expect(ICMP_FRAME).toContain('var(--media-checker-mark)');
    expect(ICMP_FRAME).toContain('bg-[var(--card-bg)]');
    expect(ICMP_FRAME).not.toContain('bg-[var(--surface-5)]');
  });
});
