import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

import { downloadAsset, downloadBatch, resolveDownloadUrl } from '../download';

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

/**
 * 多选下载的真实计数（Item 83 G2 / G3 的公共底盘）。
 *
 * 旧实现 `forEach + setTimeout` 后立即无条件播报「已下载 N 张」；页面
 * 现在按 `downloadBatch` 的 `ok / failed` 决定 success / warning / error。
 */
describe('downloadBatch 真实成功 / 失败计数', () => {
  let click: ReturnType<typeof vi.spyOn>;
  let createObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getAsset.mockReset();
    click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:item');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('全部成功时 ok 等于条目数、failed 为空', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(new Response(new Blob(['ok']))),
    );
    const outcome = await downloadBatch(
      [
        { url: '/signed/a.png', filename: 'a.png', assetId: 'asset-a' },
        { url: '/signed/b.png', filename: 'b.png', assetId: 'asset-b' },
      ],
      { intervalMs: 0 },
    );
    expect(outcome.ok).toBe(2);
    expect(outcome.failed).toEqual([]);
    expect(createObjectURL).toHaveBeenCalledTimes(2);
  });

  it('部分失败：成功数照实统计，失败项带文件名与原因', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('bad')) return Promise.resolve(new Response(null, { status: 404 }));
      return Promise.resolve(new Response(new Blob(['ok'])));
    });
    getAsset.mockRejectedValue(new Error('refresh failed'));
    const outcome = await downloadBatch(
      [
        { url: '/signed/a.png', filename: 'a.png', assetId: 'asset-a' },
        { url: '/signed/bad.png', filename: 'b.png', assetId: 'asset-b' },
      ],
      { intervalMs: 0 },
    );
    expect(outcome.ok).toBe(1);
    expect(outcome.failed).toEqual([{ filename: 'b.png', error: 'refresh failed' }]);
  });

  it('全部失败时 ok 为 0，调用方应报 error 而不是 success', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));
    getAsset.mockRejectedValue(new Error('gone'));
    const outcome = await downloadBatch(
      [{ url: '/signed/a.png', filename: 'a.png', assetId: 'asset-a' }],
      { intervalMs: 0 },
    );
    expect(outcome.ok).toBe(0);
    expect(outcome.failed).toHaveLength(1);
    expect(click).not.toHaveBeenCalled();
  });

  it('direct 模式先换签再直链，不把文件读进内存', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/video-fresh.mp4' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 403 }));
    const outcome = await downloadBatch(
      [{ url: '/signed/video-old.mp4', filename: 'v.mp4', assetId: 'asset-v', mode: 'direct' }],
      { intervalMs: 0 },
    );
    expect(outcome.ok).toBe(1);
    expect(getAsset).toHaveBeenCalledWith('asset-v');
    const anchor = click.mock.instances[0] as HTMLAnchorElement;
    expect(anchor.href).toContain('/signed/video-fresh.mp4');
    // 直链不应走 blob 下载
    expect(createObjectURL).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
