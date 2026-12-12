import { describe, expect, it, vi } from 'vitest';

import { StorageCleanupService } from './storage-cleanup.service';

/**
 * 孤儿对象重试队列的三条约定：
 *   1. 成功删除必须删行，否则同一对象会被反复重试；
 *   2. 失败必须累加次数并推后下次时间，且错误落库可查；
 *   3. 存储后端未启用时不能静默丢行 —— 配置恢复后还要接着删。
 */
function setup(
  options: {
    rows?: Array<Record<string, unknown>>;
    provider?: { deleteStrict: ReturnType<typeof vi.fn> } | null;
  } = {},
) {
  const prisma = {
    objectDeletionRetry: {
      findMany: vi.fn().mockResolvedValue(options.rows ?? []),
      delete: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      upsert: vi.fn().mockResolvedValue({}),
    },
  };
  const storage = {
    get: vi.fn(() =>
      options.provider === null
        ? undefined
        : (options.provider ?? { deleteStrict: vi.fn().mockResolvedValue(undefined) }),
    ),
  };
  const service = new StorageCleanupService(prisma as never, storage as never);
  return { service, prisma, storage };
}

describe('StorageCleanupService.drain', () => {
  it('删除成功后删行', async () => {
    const deleteStrict = vi.fn().mockResolvedValue(undefined);
    const { service, prisma } = setup({
      rows: [{ id: 'r1', storageBackend: 's3', storageKey: 'a/b.png', attempts: 0 }],
      provider: { deleteStrict },
    });

    const result = await service.drain();

    expect(deleteStrict).toHaveBeenCalledWith('a/b.png');
    expect(prisma.objectDeletionRetry.delete).toHaveBeenCalledWith({ where: { id: 'r1' } });
    expect(result).toEqual({ picked: 1, removed: 1, failed: 0 });
  });

  it('删除失败累加次数并推后重试', async () => {
    const deleteStrict = vi.fn().mockRejectedValue(new Error('ETIMEDOUT'));
    const { service, prisma } = setup({
      rows: [{ id: 'r1', storageBackend: 's3', storageKey: 'a/b.png', attempts: 2 }],
      provider: { deleteStrict },
    });

    const result = await service.drain();

    expect(prisma.objectDeletionRetry.delete).not.toHaveBeenCalled();
    const update = prisma.objectDeletionRetry.update.mock.calls[0][0];
    expect(update.where).toEqual({ id: 'r1' });
    expect(update.data.attempts).toBe(3);
    expect(update.data.lastError).toContain('ETIMEDOUT');
    expect(update.data.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());
    expect(result).toEqual({ picked: 1, removed: 0, failed: 1 });
  });

  it('存储后端未启用时保留行，等配置恢复后继续', async () => {
    const { service, prisma } = setup({
      rows: [{ id: 'r1', storageBackend: 's3', storageKey: 'a/b.png', attempts: 0 }],
      provider: null,
    });

    const result = await service.drain();

    const update = prisma.objectDeletionRetry.update.mock.calls[0][0];
    expect(update.data.lastError).toContain('存储后端未启用');
    expect(result.failed).toBe(1);
  });
});

describe('StorageCleanupService.enqueue', () => {
  it('按 (backend, key) 去重入队，并立即允许重试', async () => {
    const { service, prisma } = setup();

    await service.enqueue('local', 'original/202612/a.png', new Error('EACCES'));

    const call = prisma.objectDeletionRetry.upsert.mock.calls[0][0];
    expect(call.where).toEqual({
      storageBackend_storageKey: {
        storageBackend: 'local',
        storageKey: 'original/202612/a.png',
      },
    });
    expect(call.create.lastError).toContain('EACCES');
    expect(call.update.nextAttemptAt).toBeInstanceOf(Date);
  });
});
