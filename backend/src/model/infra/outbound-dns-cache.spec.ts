import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * DNS 短缓存的边界：
 *   1. 同一域名在 TTL 内只解析一次；
 *   2. 并发解析合并成一次（避免缓存未命中时同时打几十个查询）；
 *   3. 过期后重新解析，DNS 变更不会被困在缓存里；
 *   4. 解析失败不入缓存 —— 一次抖动不能变成 30 秒的持续失败。
 *
 * 缓存的是**解析结果**，不是放行判定：私网 / 保留网段的校验每次都重新执行，
 * 这条由 outbound.spec.ts 的网段用例覆盖。
 */
const state = vi.hoisted(() => ({ calls: [] as string[] }));

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(async (host: string) => {
    state.calls.push(host);
    return [{ address: '93.184.216.34', family: 4 }];
  }),
}));

import { lookup as dnsLookup } from 'node:dns/promises';
import { clearOutboundDnsCache, resolveOutboundHost } from './outbound';

describe('出站 DNS 短缓存', () => {
  beforeEach(() => {
    clearOutboundDnsCache();
    state.calls.length = 0;
    vi.mocked(dnsLookup).mockClear();
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearOutboundDnsCache();
  });

  it('TTL 内同一域名只解析一次', async () => {
    await resolveOutboundHost('example.com', false);
    await resolveOutboundHost('example.com', false);

    expect(state.calls).toEqual(['example.com']);
  });

  it('并发的同域名解析合并成一次查询', async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, () => resolveOutboundHost('example.com', false)),
    );

    expect(results.every((addresses) => addresses[0] === '93.184.216.34')).toBe(true);
    expect(state.calls).toEqual(['example.com']);
  });

  it('超过 TTL 后重新解析', async () => {
    vi.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') });
    await resolveOutboundHost('example.com', false);
    vi.setSystemTime(new Date('2026-01-01T00:00:31Z'));
    await resolveOutboundHost('example.com', false);

    expect(state.calls).toEqual(['example.com', 'example.com']);
  });

  it('解析失败不入缓存，下一次会重新查询', async () => {
    vi.mocked(dnsLookup).mockRejectedValueOnce(new Error('EAI_AGAIN'));

    await expect(resolveOutboundHost('example.com', false)).rejects.toMatchObject({
      code: 'dns_failed',
    });
    await expect(resolveOutboundHost('example.com', false)).resolves.toEqual(['93.184.216.34']);

    // 失败那次不走 mock 实现，state.calls 只记录成功调用，因此直接数实际查询次数
    expect(vi.mocked(dnsLookup).mock.calls.map(([host]) => host)).toEqual([
      'example.com',
      'example.com',
    ]);
  });
});
