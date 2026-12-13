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
 * 定时器本身由 `@nestjs/schedule` 的 `@Interval` 在应用 bootstrap 时挂载，
 * 单测不复制调度器：直接驱动一轮刷新，验证快照更新与失败隔离。
 */
function tick(service: SettingsService): Promise<void> {
  return (service as unknown as { refreshRuntime(): Promise<void> }).refreshRuntime();
}

/**
 * `runtime()` 是同步读取静态快照，只有 `refresh()` 会更新它。
 * 刷新若只挂在请求路径的 `get()` 上，没有流量时后台开关不会按承诺的 3 秒生效。
 */
describe('SettingsService 运行时快照刷新', () => {
  const key = 'system.rateLimitEnabled';

  afterEach(() => {
    runtimeStore().delete(key);
  });

  it('周期刷新在没有业务读取时也会更新 runtime()', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ key, value: 'false', updatedBy: null, updatedAt: new Date() }]);
    const service = build(findMany);

    await service.onModuleInit();
    expect(SettingsService.runtime(key, true)).toBe(true);

    await tick(service);

    expect(findMany).toHaveBeenCalledTimes(2);
    expect(SettingsService.runtime(key, true)).toBe(false);
  });

  it('单轮刷新失败沿用上一份快照，下一轮继续刷新', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValueOnce([]);
    const service = build(findMany);

    await service.onModuleInit();
    await tick(service);
    expect(SettingsService.runtime(key, true)).toBe(true);

    await tick(service);
    expect(findMany).toHaveBeenCalledTimes(3);
  });
});
