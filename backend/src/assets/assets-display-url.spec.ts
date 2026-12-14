import { describe, expect, it, vi } from 'vitest';

import { AssetUrlService } from '../storage/asset-url.service';
import { AssetsService } from './assets.service';

/**
 * 素材读接口的下发地址。
 *
 * 云端素材的 `sourceUrl` 是写入时的预签名链接，有效期过后 OSS 直接 403；
 * 列表与单个读取都必须在下发前按 `storageKey` 重新签名，否则素材库整页破图。
 */
describe('素材读接口的下发地址', () => {
  const cloudAsset = {
    id: 'asset-cloud',
    ownerId: 'owner-1',
    sourceUrl: 'https://oss.example/x.jpg?X-Amz-Signature=stale',
    storageBackend: 's3',
    storageKey: 'original/x.jpg',
    aigcMeta: '{}',
  };
  const localAsset = {
    id: 'asset-local',
    ownerId: 'owner-1',
    sourceUrl: '/uploads/original/y.jpg',
    storageBackend: 'local',
    storageKey: 'original/y.jpg',
    aigcMeta: '{}',
  };

  function createService(
    readUrl: (asset: { storageBackend?: string | null }) => Promise<string | null>,
    thumbUrl: (
      asset: { storageBackend?: string | null },
      width: number,
    ) => Promise<string | null> = async () => null,
  ) {
    const prisma = {
      asset: {
        findMany: vi.fn().mockResolvedValue([cloudAsset, localAsset]),
        count: vi.fn().mockResolvedValue(2),
        findFirst: vi.fn().mockResolvedValue(cloudAsset),
      },
    };
    const storage = { readUrl: vi.fn(readUrl), thumbUrl: vi.fn(thumbUrl) };
    const signedUrl = {
      displayUrl: (url: string | null) => url,
      sign: vi.fn().mockReturnValue(null),
    };
    return new AssetsService(
      prisma as never,
      storage as never,
      new AssetUrlService(storage as never, signedUrl as never),
      signedUrl as never,
      {} as never,
    );
  }

  it('列表里云端素材按 storageKey 重签，本地素材保持原路径', async () => {
    const readUrl = vi.fn(async (asset: { storageBackend?: string | null }) =>
      asset.storageBackend === 's3' ? 'https://oss.example/x.jpg?X-Amz-Signature=fresh' : null,
    );

    const result = await createService(readUrl).list('owner-1');

    expect(result.items[0].sourceUrl).toBe('https://oss.example/x.jpg?X-Amz-Signature=fresh');
    expect(result.items[1].sourceUrl).toBe('/uploads/original/y.jpg');
  });

  it('单个素材读取同样下发重签后的地址', async () => {
    const readUrl = vi.fn().mockResolvedValue('https://oss.example/x.jpg?X-Amz-Signature=fresh');

    const asset = await createService(readUrl).getOne('owner-1', 'asset-cloud');

    expect(asset.sourceUrl).toBe('https://oss.example/x.jpg?X-Amz-Signature=fresh');
  });

  it('云端素材附带缩略图地址，本地素材交给 ?w= 中间件', async () => {
    const readUrl = vi.fn().mockResolvedValue(null);
    const thumbUrl = vi.fn(async (asset: { storageBackend?: string | null }) =>
      asset.storageBackend === 's3'
        ? 'https://oss.example/x.jpg?x-oss-process=image%2Fresize%2Cw_640'
        : null,
    );

    const result = await createService(readUrl, thumbUrl).list('owner-1');

    expect(result.items[0].thumbUrl).toBe(
      'https://oss.example/x.jpg?x-oss-process=image%2Fresize%2Cw_640',
    );
    expect(result.items[1].thumbUrl).toBeNull();
  });
});
