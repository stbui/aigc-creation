import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AssetsService } from './assets.service';

describe('AssetsService 原图上传', () => {
  let root = '';
  let previousUploadDir: string | undefined;

  afterEach(async () => {
    if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousUploadDir;
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('把临时文件的 Buffer 原样传给存储，不触发图片处理', async () => {
    root = await mkdtemp(join(tmpdir(), 'asset-original-bytes-'));
    await mkdir(join(root, 'original'), { recursive: true });
    previousUploadDir = process.env.UPLOAD_DIR;
    process.env.UPLOAD_DIR = root;
    const input = Buffer.from('arbitrary bytes that are not an image');
    const filename = 'upload-test.png';
    await writeFile(join(root, 'original', filename), input);

    const provider = {
      backend: 'local' as const,
      put: vi.fn().mockImplementation(async (_key: string, data: Buffer, contentType: string) => ({
        key: _key,
        sizeBytes: data.length,
        contentType,
      })),
      url: vi.fn().mockResolvedValue('/uploads/original/test.png'),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const asset = { id: 'asset-1', ownerId: 'owner-1', sourceUrl: '/uploads/original/test.png' };
    const tx = {
      project: { findFirst: vi.fn().mockResolvedValue({ id: 'project-1' }) },
      asset: { create: vi.fn().mockResolvedValue(asset) },
    };
    const prisma = {
      project: { findFirst: vi.fn().mockResolvedValue({ ownerId: 'owner-1' }) },
      $transaction: vi.fn().mockImplementation((callback: (client: typeof tx) => unknown) => callback(tx)),
    };
    const storage = {
      getActive: vi.fn().mockReturnValue(provider),
      buildKey: vi.fn().mockReturnValue('original/test.png'),
    };
    const service = new AssetsService(
      prisma as never,
      storage as never,
      { sign: vi.fn().mockReturnValue(null) } as never,
    );

    await service.createOriginal(
      'owner-1',
      'project-1',
      { filename, originalname: filename, size: input.length, mimetype: 'image/png' },
    );

    expect(provider.put).toHaveBeenCalledOnce();
    const stored = provider.put.mock.calls[0][1] as Buffer;
    expect(stored.equals(input)).toBe(true);
    expect(tx.asset.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ width: null, height: null, sizeBytes: input.length }),
    });
  });
});
