import { afterEach, describe, expect, it, vi } from 'vitest';

import { SettingsService } from './settings.service';

function runtimeStore(): Map<string, unknown> {
  return (SettingsService as unknown as { runtimeValues: Map<string, unknown> }).runtimeValues;
}

function build(findMany: ReturnType<typeof vi.fn>): SettingsService {
  const cache = { get: vi.fn(), set: vi.fn(), del: vi.fn() };
  return new SettingsService({ systemSetting: { findMany } } as never, {} as never, cache as never);
}

/**
 * `runtime()` 是同步读取静态快照，只有 `refresh()` 会更新它。
 * 刷新若只挂在请求路径的 `get()` 上，没有流量时后台开关不会按承诺的 3 秒生效。
 */
describe('SettingsService 运行时快照刷新', () => {
  const key = 'system.rateLimitEnabled';

  afterEach(() => {
    vi.useRealTimers();
    runtimeStore().delete(key);
  });

  it('没有任何业务读取时也按周期刷新 runtime()', async () => {
    vi.useFakeTimers();
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ key, value: 'false', updatedBy: null, updatedAt: new Date() }]);
    const service = build(findMany);

    await service.onModuleInit();
    expect(SettingsService.runtime(key, true)).toBe(true);

    await vi.advanceTimersByTimeAsync(3000);

    expect(findMany).toHaveBeenCalledTimes(2);
    expect(SettingsService.runtime(key, true)).toBe(false);
    service.onModuleDestroy();
  });

  it('单轮刷新失败沿用上一份快照，定时器继续工作', async () => {
    vi.useFakeTimers();
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValueOnce([]);
    const service = build(findMany);

    await service.onModuleInit();
    await vi.advanceTimersByTimeAsync(3000);
    expect(SettingsService.runtime(key, true)).toBe(true);

    await vi.advanceTimersByTimeAsync(3000);
    expect(findMany).toHaveBeenCalledTimes(3);
    service.onModuleDestroy();
  });
});
