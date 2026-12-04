import { describe, expect, it, vi } from 'vitest';

import { AdminSettingsService } from './settings.service';

function createService() {
  const upsert = vi.fn().mockResolvedValue({});
  const prisma = {
    systemSetting: {
      findMany: vi.fn().mockResolvedValue([]),
      upsert,
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    $transaction: vi.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
  };
  const settings = { invalidate: vi.fn() };
  const service = new AdminSettingsService(
    prisma as never,
    settings as never,
    {} as never,
    {} as never,
    {} as never,
  );
  return { service, prisma, settings, upsert };
}
