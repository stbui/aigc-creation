import { describe, expect, it, vi } from 'vitest';
import { AssetUrlService } from './asset-url.service';

/**
 * 素材地址唯一出口的行为。
 *
 * 这里钉住三条下发规则：云端地址必须重签、本地签名关闭时不能变成 null、
 * 视频对象不生成带图片处理参数的缩略图。
 */
function makeService(
  overrides: {
    readUrl?: (asset: unknown) => Promise<string | null>;
    thumbUrl?: (asset: unknown, width: number) => Promise<string | null>;
    displayUrl?: (url: string | null, options?: unknown) => string | null;
  } = {},
) {
  const storage = {
    readUrl: vi.fn(overrides.readUrl ?? (async () => 'https://signed/cloud.png')),
    thumbUrl: vi.fn(overrides.thumbUrl ?? (async () => 'https://signed/cloud-640.png')),
  };
  const signedUrl = {
    displayUrl: vi.fn(overrides.displayUrl ?? ((url: string | null) => url)),
  };
  return {
    service: new AssetUrlService(storage as never, signedUrl as never),
    storage,
    signedUrl,
  };
}

const CLOUD = {
  sourceUrl: 'https://old-presigned/cloud.png',
  storageBackend: 's3',
  storageKey: 'huojue/a.png',
};

describe('AssetUrlService', () => {
  it('resolve 用重签结果替换历史预签名地址；重签失败回落到 sourceUrl', async () => {
    const { service } = makeService({ readUrl: async () => 'https://signed/fresh.png' });
    await expect(service.resolve(CLOUD)).resolves.toBe('https://signed/fresh.png');

    const fallback = makeService({ readUrl: async () => null });
    await expect(fallback.service.resolve(CLOUD)).resolves.toBe(CLOUD.sourceUrl);
  });

  it('url 经 signedUrl.displayUrl 追加本地签名；签名关闭时保留解析结果', async () => {
    const signed = makeService({ displayUrl: (url) => String(url) + '?sig=1' });
    await expect(signed.service.url(CLOUD, { userId: 'u1' })).resolves.toBe(
      'https://signed/cloud.png?sig=1',
    );
    expect(signed.signedUrl.displayUrl).toHaveBeenCalledWith('https://signed/cloud.png', {
      userId: 'u1',
    });

    const disabled = makeService({ displayUrl: () => null });
    await expect(disabled.service.url(CLOUD)).resolves.toBe('https://signed/cloud.png');
  });

  it('thumb 对视频对象返回 null，且不向存储层索取缩略图', async () => {
    const { service, storage } = makeService();
    await expect(service.thumb({ ...CLOUD, format: 'video/mp4' }, 640)).resolves.toBeNull();
    expect(storage.thumbUrl).not.toHaveBeenCalled();
  });

  it('thumb 对不支持图片处理的后端返回 null，对云端缩略图追加签名', async () => {
    const none = makeService({ thumbUrl: async () => null });
    await expect(none.service.thumb(CLOUD, 320)).resolves.toBeNull();
    expect(none.storage.thumbUrl).toHaveBeenCalledWith(CLOUD, 320);

    const signed = makeService({ displayUrl: (url) => String(url) + '?sig=1' });
    await expect(signed.service.thumb(CLOUD, 640)).resolves.toBe(
      'https://signed/cloud-640.png?sig=1',
    );
  });

  it('preview 优先缩略图，取不到时退回原图', async () => {
    const thumbed = makeService();
    await expect(thumbed.service.preview(CLOUD)).resolves.toBe('https://signed/cloud-640.png');
    expect(thumbed.storage.readUrl).not.toHaveBeenCalled();

    const plain = makeService({ thumbUrl: async () => null });
    await expect(plain.service.preview(CLOUD)).resolves.toBe('https://signed/cloud.png');
  });
});
