import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

import { downloadAsset, resolveDownloadUrl } from '../download';

describe('downloadAsset signed URL fallback', () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download');
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

  beforeEach(() => {
    getAsset.mockReset();
    click.mockClear();
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    vi.useRealTimers();
  });

  it('无 assetId 保持直接链接下载，不请求 fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await downloadAsset('/uploads/a.png', 'a.png');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('当前 URL 成功时使用 blob 下载并异步清理 object URL', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(new Blob(['ok'])));
    vi.useFakeTimers();
    await downloadAsset('/signed/a.png', 'a.png', 'asset-a');
    expect(getAsset).not.toHaveBeenCalled();
    expect(getAsset).not.toHaveBeenCalled();
  });

  it('当前 URL 非 2xx 时刷新素材签名并重试', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/a-new.png', sourceUrl: '/uploads/a.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['ok'])));
    await downloadAsset('/signed/a-old.png', 'a.png', 'asset-a');
    expect(getAsset).toHaveBeenCalledWith('asset-a');
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/signed/a-new.png');
    fetchSpy.mockRestore();
  });

  it('刷新失败时向调用方抛错且不创建下载 object URL', async () => {
    getAsset.mockRejectedValue(new Error('refresh failed'));
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('expired'));
    await expect(downloadAsset('/signed/a-old.png', 'a.png', 'asset-a')).rejects.toThrow('refresh failed');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('resolveDownloadUrl 在 HEAD 失败后返回刷新地址', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/a-new.png' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 403 }));
    await expect(resolveDownloadUrl('/signed/a-old.png', 'asset-a')).resolves.toBe('/signed/a-new.png');
    expect(getAsset).toHaveBeenCalledWith('asset-a');
  });
});
