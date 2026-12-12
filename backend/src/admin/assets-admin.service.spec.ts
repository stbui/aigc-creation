import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminAssetsService } from './assets-admin.service';

describe('AdminAssetsService 删除顺序', () => {
  let prisma: {
    asset: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    generationTask: { findMany: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let storage: { get: ReturnType<typeof vi.fn> };
  let provider: { delete: ReturnType<typeof vi.fn> };
  let service: AdminAssetsService;

  beforeEach(() => {
    prisma = {
      asset: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
      generationTask: { findMany: vi.fn() },
      $transaction: vi.fn(),
    };
    provider = { delete: vi.fn().mockResolvedValue(undefined) };
    storage = { get: vi.fn(() => provider) };
    service = new AdminAssetsService(prisma as never, storage as never, {} as never);
  });

  it('素材事务失败时不删除对象存储文件', async () => {
    prisma.asset.findUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'uploads/asset-1.png',
      storageBackend: 's3',
    });
    prisma.$transaction.mockRejectedValue(new Error('db failed'));

    await expect(service.remove('asset-1')).rejects.toThrow('db failed');
    expect(storage.get).not.toHaveBeenCalled();
    expect(provider.delete).not.toHaveBeenCalled();
  });

  it('素材事务提交后才删除对象存储文件', async () => {
    prisma.asset.findUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'uploads/asset-1.png',
      storageBackend: 's3',
    });
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    prisma.$transaction.mockImplementation(async (work: (tx: unknown) => unknown) =>
      work({
        generationTask: {
          findMany: vi.fn().mockResolvedValue([
            { id: 'task-1', outputAssetId: 'asset-1', outputAssetIds: '["asset-1"]' },
          ]),
          deleteMany,
        },
        asset: { delete: vi.fn().mockResolvedValue({}) },
      }),
    );

    await expect(service.remove('asset-1')).resolves.toEqual({ id: 'asset-1', removedTasks: 1 });
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: 'task-1' } });
    expect(storage.get).toHaveBeenCalledWith('s3');
    expect(provider.delete).toHaveBeenCalledWith('uploads/asset-1.png');
  });

  it('旧批量状态接口逐条返回成功与失败结果', async () => {
    prisma.asset.findMany.mockResolvedValue([{ id: 'asset-1' }]);
    prisma.asset.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.setStatusMany(['asset-1', 'asset-missing'], 'hidden'),
    ).resolves.toEqual({
      total: 2,
      succeeded: 1,
      failed: 1,
      count: 1,
      status: 'hidden',
      results: [
        {
          id: 'asset-1',
          ok: true,
          data: { id: 'asset-1', status: 'hidden' },
        },
        {
          id: 'asset-missing',
          ok: false,
          message: '素材不存在',
        },
      ],
    });
    expect(prisma.asset.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['asset-1'] } },
      data: { status: 'hidden' },
    });
  });

  it('批量改状态只发两次查询，不再逐条 findUnique + update', async () => {
    prisma.asset.findMany.mockResolvedValue([{ id: 'asset-1' }, { id: 'asset-2' }]);
    prisma.asset.updateMany.mockResolvedValue({ count: 2 });

    await expect(service.setStatusMany(['asset-1', 'asset-2', 'asset-2'], 'visible')).resolves.toMatchObject({
      total: 2,
      succeeded: 2,
      failed: 0,
      count: 2,
      status: 'visible',
    });

    expect(prisma.asset.findMany).toHaveBeenCalledOnce();
    expect(prisma.asset.updateMany).toHaveBeenCalledOnce();
    expect(prisma.asset.findUnique).not.toHaveBeenCalled();
    expect(prisma.asset.update).not.toHaveBeenCalled();
  });

  it('batchAction 的下架走批量状态，删除仍逐条执行', async () => {
    prisma.asset.findMany.mockResolvedValue([{ id: 'asset-1' }]);
    prisma.asset.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.batchAction(['asset-1'], 'hide')).resolves.toMatchObject({
      succeeded: 1,
      results: [{ id: 'asset-1', ok: true, data: { id: 'asset-1', status: 'hidden' } }],
    });
    expect(prisma.asset.updateMany).toHaveBeenCalledOnce();

    prisma.asset.findUnique.mockResolvedValue({
      id: 'asset-2',
      storageKey: null,
      storageBackend: 'local',
    });
    prisma.$transaction.mockImplementation(async (work: (tx: unknown) => unknown) =>
      work({
        generationTask: { findMany: vi.fn().mockResolvedValue([]), deleteMany: vi.fn() },
        asset: { delete: vi.fn().mockResolvedValue({}) },
      }),
    );

    await expect(service.batchAction(['asset-2'], 'delete')).resolves.toMatchObject({
      succeeded: 1,
      results: [{ id: 'asset-2', ok: true, data: { id: 'asset-2', removedTasks: 0 } }],
    });
    expect(prisma.asset.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'asset-2' } }),
    );
  });

  it('删除多产出中的首图时保留任务并提升下一张', async () => {
    prisma.asset.findUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: null,
      storageBackend: 'local',
    });
    const update = vi.fn().mockResolvedValue({});
    const deleteMany = vi.fn();
    prisma.$transaction.mockImplementation(async (work: (tx: unknown) => unknown) =>
      work({
        generationTask: {
          findMany: vi.fn().mockResolvedValue([
            {
              id: 'task-1',
              outputAssetId: 'asset-1',
              outputAssetIds: '["asset-1","asset-2"]',
            },
          ]),
          update,
          deleteMany,
        },
        asset: { delete: vi.fn().mockResolvedValue({}) },
      }),
    );

    await expect(service.remove('asset-1')).resolves.toEqual({ id: 'asset-1', removedTasks: 0 });
    expect(update).toHaveBeenCalledWith({
      where: { id: 'task-1' },
      data: { outputAssetId: 'asset-2', outputAssetIds: '["asset-2"]' },
    });
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('删除影响统计包含 JSON 多产出中的非首图', async () => {
    prisma.asset.findUnique.mockResolvedValue({
      id: 'asset-2',
      sizeBytes: 10,
      storageBackend: 'local',
    });
    prisma.generationTask.findMany.mockResolvedValue([
      { id: 'task-1', outputAssetId: 'asset-1', outputAssetIds: '["asset-1","asset-2"]' },
      { id: 'task-2', outputAssetId: 'asset-2', outputAssetIds: '["asset-2"]' },
    ]);

    await expect(service.impact('asset-2')).resolves.toEqual({
      sizeBytes: 10,
      tasks: 2,
      storageBackend: 'local',
    });
  });


});

describe('AdminAssetsService 统计', () => {
  it('总量、分组与体积汇总并行发起，结果按维度拼装', async () => {
    const prisma = {
      asset: {
        count: vi.fn().mockResolvedValue(3),
        groupBy: vi
          .fn()
          .mockResolvedValueOnce([{ status: 'visible', _count: { _all: 2 } }])
          .mockResolvedValueOnce([{ storageBackend: 'local', _count: { _all: 3 } }])
          .mockResolvedValueOnce([{ kind: 'original', _count: { _all: 1 } }]),
        aggregate: vi.fn().mockResolvedValue({ _sum: { sizeBytes: 2048 } }),
      },
    };
    const service = new AdminAssetsService(prisma as never, {} as never, {} as never);

    const pending = service.stats();
    // 串行实现只会先发 count；并行实现下三类 groupBy 与 aggregate 已经发出
    expect(prisma.asset.groupBy).toHaveBeenCalledTimes(3);
    expect(prisma.asset.aggregate).toHaveBeenCalledOnce();

    await expect(pending).resolves.toMatchObject({
      total: 3,
      totalBytes: 2048,
      totalMb: 0,
      byStatus: { visible: 2 },
      byBackend: { local: 3 },
      byKind: { original: 1 },
    });
  });
});
