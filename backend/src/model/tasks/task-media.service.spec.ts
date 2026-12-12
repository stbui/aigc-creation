import { Jimp } from 'jimp';
import { describe, expect, it, vi } from 'vitest';

import { TaskMediaService, generatedOutputStorageKey } from './task-media.service';

const TASK = {
  id: 'task-1',
  projectId: 'project-1',
  ownerId: 'owner-1',
  capability: 'main_image',
  params: '{}',
};

function existingAsset(id = 'asset-existing') {
  return {
    id,
    aigcMeta: JSON.stringify({ labeled: false, metadata: false, visible: false, method: 'api-only' }),
  };
}

function setup(options: { existing?: unknown[]; createError?: unknown } = {}) {
  const prisma = {
    generationTask: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
    },
    asset: {
      findFirst: vi.fn().mockResolvedValue(options.existing?.shift() ?? null),
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      create: options.createError
        ? vi.fn().mockRejectedValue(options.createError)
        : vi
            .fn()
            .mockImplementation(({ data }: { data: { storageKey: string } }) =>
              Promise.resolve({ id: `asset-${data.storageKey}`, ...data }),
            ),
    },
  };
  const provider = {
    backend: 'local',
    put: vi.fn().mockResolvedValue({ key: '', sizeBytes: 10, contentType: 'video/mp4' }),
    url: vi.fn().mockResolvedValue('/uploads/generated.mp4'),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const storage = {
    getActive: vi.fn().mockReturnValue(provider),
    get: vi.fn().mockReturnValue(provider),
  };
  const service = new TaskMediaService(prisma as never, storage as never, {} as never);
  return { service, prisma, provider, storage };
}

const VIDEO_OUTPUT = { buffer: Buffer.from('video'), format: 'video/mp4', durationMs: 1000 };

describe('TaskMediaService 产物落盘', () => {
  it('产出使用任务内确定性 key', async () => {
    const { service, provider, prisma } = setup();

    await expect(service.persist(TASK, [VIDEO_OUTPUT])).resolves.toHaveLength(1);

    expect(provider.put).toHaveBeenCalledWith(
      'generated/task/task-1/output-1.mp4',
      VIDEO_OUTPUT.buffer,
      'video/mp4',
    );
    expect(prisma.asset.create).toHaveBeenCalledOnce();
  });

  it('已登记 Asset 时直接复用，不重复写文件', async () => {
    const { service, provider, prisma } = setup({ existing: [existingAsset()] });

    await expect(service.persist(TASK, [VIDEO_OUTPUT])).resolves.toMatchObject([
      { assetId: 'asset-existing' },
    ]);

    expect(provider.put).not.toHaveBeenCalled();
    expect(prisma.asset.create).not.toHaveBeenCalled();
  });

  it('写文件后建 Asset 失败时清理孤儿文件', async () => {
    const { service, provider } = setup({ createError: new Error('db unavailable') });

    await expect(service.persist(TASK, [VIDEO_OUTPUT])).rejects.toThrow('db unavailable');

    expect(provider.delete).toHaveBeenCalledWith('generated/task/task-1/output-1.mp4');
  });

  it('P2002 并发冲突回查已有 Asset，不删除对方文件', async () => {
    const duplicate = Object.assign(new Error('unique constraint'), { code: 'P2002' });
    const { service, provider, prisma } = setup({ createError: duplicate });
    prisma.asset.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existingAsset('asset-concurrent'));

    await expect(service.persist(TASK, [VIDEO_OUTPUT])).resolves.toMatchObject([
      { assetId: 'asset-concurrent' },
    ]);
    expect(provider.delete).not.toHaveBeenCalled();
  });

  it('第二张失败只清理第二张，重试复用第一张', async () => {
    const { service, provider, prisma } = setup();
    const key1 = generatedOutputStorageKey(TASK.id, 0, 'mp4');
    const key2 = generatedOutputStorageKey(TASK.id, 1, 'mp4');
    const saved = new Map<string, { id: string; aigcMeta: string; storageKey: string }>();
    let failSecondWrite = true;

    prisma.asset.findFirst.mockImplementation(({ where }: { where: { storageKey: string } }) =>
      Promise.resolve(saved.get(where.storageKey) ?? null),
    );
    prisma.asset.create.mockImplementation(({ data }: { data: { storageKey: string } }) => {
      const asset = {
        id: `asset-${data.storageKey}`,
        aigcMeta: existingAsset().aigcMeta,
        ...data,
      };
      saved.set(data.storageKey, asset);
      return Promise.resolve(asset);
    });
    provider.put.mockImplementation((key: string) => {
      if (key === key2 && failSecondWrite) {
        failSecondWrite = false;
        return Promise.reject(new Error('object store unavailable'));
      }
      return Promise.resolve({ key, sizeBytes: 10, contentType: 'video/mp4' });
    });

    const outputs = [VIDEO_OUTPUT, { ...VIDEO_OUTPUT, buffer: Buffer.from('video-2') }];
    await expect(service.persist(TASK, outputs)).rejects.toThrow('object store unavailable');
    expect(provider.delete).toHaveBeenCalledWith(key2);
    expect(provider.delete).not.toHaveBeenCalledWith(key1);

    await expect(service.persist(TASK, outputs)).resolves.toHaveLength(2);
    expect(provider.put).toHaveBeenCalledTimes(3);
    expect(prisma.asset.create).toHaveBeenCalledTimes(2);
  });

  it('协议要求公网地址时使用存储后端的安全 HTTPS 地址', async () => {
    const { service, provider } = setup();
    provider.url.mockResolvedValue('https://cdn.example.com/original/a.png');

    await expect(
      service.toReference(Buffer.from('png'), 'image/png', {
        id: 'asset-1',
        preferUrl: true,
        publicUrl: await (service as any).publicAssetUrl({
          storageKey: 'original/a.png',
          storageBackend: 'local',
        }),
      }),
    ).resolves.toMatchObject({ url: 'https://cdn.example.com/original/a.png' });
  });

  it('协议要求公网地址但未配置时拒绝，不静默退回 data URL', async () => {
    const { service } = setup();

    await expect(
      service.toReference(Buffer.from('png'), 'image/png', { preferUrl: true }),
    ).rejects.toThrow('未配置安全的公网素材 URL');
  });

  it('未要求公网地址时保留 data URL 兼容行为', async () => {
    const { service } = setup();

    await expect(
      service.toReference(Buffer.from('png'), 'image/png'),
    ).resolves.toMatchObject({ dataUrl: 'data:image/png;base64,cG5n' });
  });

  it('协议要求公网地址时，遮罩也使用安全 HTTPS 地址', async () => {
    const { service, provider, prisma } = setup();
    provider.url.mockResolvedValue('https://cdn.example.com/masks/mask.png');
    prisma.asset.findFirst.mockResolvedValue({
      id: 'mask-1',
      sourceUrl: '/uploads/mask.png',
      storageKey: 'original/mask.png',
      storageBackend: 'local',
      format: 'image/png',
    });
    const png = await new Jimp({ width: 1, height: 1, color: 0x00000000 }).getBuffer('image/png');
    vi.spyOn(service, 'readAssetBytes').mockResolvedValue(png);

    const result = await service.maskReference(
      'mask-1',
      'owner-1',
      {
        id: 'source-1',
        format: 'image/png',
        sourceUrl: '/uploads/source.png',
        storageKey: 'original/source.png',
        storageBackend: 'local',
      },
      { requiresPublicMediaUrls: true },
    );

    expect(result).toMatchObject({ role: 'mask', url: 'https://cdn.example.com/masks/mask.png' });
    expect(result).not.toHaveProperty('dataUrl');
  });

  it('任务 id 会清洗为安全路径段', () => {
    expect(generatedOutputStorageKey('../a b', 0, 'png')).toBe(
      'generated/task/___a_b/output-1.png',
    );
  });

  it('成功收口 CAS 失败后只清理本次新建且未被任务引用的素材', async () => {
    const { service, provider, prisma, storage } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({ status: 'cancelled' });
    prisma.asset.findMany.mockResolvedValue([
      {
        id: 'asset-1',
        storageBackend: 'local',
        storageKey: 'generated/task/task-1/output-1.mp4',
      },
    ]);

    await expect(
      service.discardCreated('task-1', [
        {
          assetId: 'asset-1',
          buffer: VIDEO_OUTPUT.buffer,
          format: VIDEO_OUTPUT.format,
          aigcMeta: {
            labeled: false,
            metadata: false,
            visible: false,
            method: 'api-only',
          },
          created: true,
        },
      ]),
    ).resolves.toBe(1);

    expect(prisma.asset.deleteMany).toHaveBeenCalledWith({ where: { id: 'asset-1' } });
    expect(storage.get).toHaveBeenCalledWith('local');
    expect(provider.delete).toHaveBeenCalledWith('generated/task/task-1/output-1.mp4');
  });

  it('任务仍在运行时不能删除并发执行者可能复用的素材', async () => {
    const { service, provider, prisma } = setup();
    prisma.generationTask.findUnique.mockResolvedValue({ status: 'running' });

    await expect(
      service.discardCreated('task-1', [
        {
          assetId: 'asset-1',
          buffer: VIDEO_OUTPUT.buffer,
          format: VIDEO_OUTPUT.format,
          aigcMeta: {
            labeled: false,
            metadata: false,
            visible: false,
            method: 'api-only',
          },
          created: true,
        },
      ]),
    ).resolves.toBe(0);

    expect(prisma.asset.deleteMany).not.toHaveBeenCalled();
    expect(provider.delete).not.toHaveBeenCalled();
  });
});

describe('TaskMediaService 轮询素材占位', () => {
  it('只保留顺序与遮罩角色，不查库也不读字节', () => {
    const { service, prisma, storage } = setup();

    const stubs = service.inputReferenceStubs(['asset-a', 'asset-b'], 'asset-mask');

    expect(stubs.images).toEqual([
      { id: 'asset-a', order: 0 },
      { id: 'asset-b', order: 1 },
    ]);
    expect(stubs.mask).toMatchObject({ id: 'asset-mask', kind: 'mask', role: 'mask' });
    expect(prisma.asset.findMany).not.toHaveBeenCalled();
    expect(storage.get).not.toHaveBeenCalled();
  });
});
