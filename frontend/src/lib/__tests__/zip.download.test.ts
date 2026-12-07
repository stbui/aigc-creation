import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

import { downloadUrlsAsZip } from '../zip';

/**
 * `downloadUrlsAsZip` 的四类边界（Item 83 G14）。
 *
 * 改造前：任一地址失败即整包 reject，调用方只能退回「逐张 setTimeout」，
 * 用户仍可能看到无条件成功提示；签名过期时整包直接失败。
 * 现在：空输入抛错、单张失败不中断、全部失败才抛错、410 / 40104 先换签再拉。
 */
describe('downloadUrlsAsZip', () => {
  // vitest 配置了 `restoreMocks`，spy 必须在每个用例内重建，否则首个用例后失效
  let click: ReturnType<typeof vi.spyOn>;
  let createObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getAsset.mockReset();
    click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:zip');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('空输入直接抛错，不产出空包、不触发下载', async () => {
    await expect(downloadUrlsAsZip('empty.zip', [])).rejects.toThrow('没有可打包的图片');
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it('部分失败：成功的照常打包，失败项按文件名回报', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('bad')) return Promise.resolve(new Response(null, { status: 500 }));
      return Promise.resolve(new Response(new Blob(['ok'])));
    });

    const outcome = await downloadUrlsAsZip('partial.zip', [
      { name: '01.png', url: '/uploads/good-1.png' },
      { name: '02.png', url: '/uploads/bad.png' },
      { name: '03.png', url: '/uploads/good-3.png' },
    ]);

    expect(outcome.packed).toBe(2);
    expect(outcome.failed).toEqual([{ name: '02.png', reason: '图片下载失败：500' }]);
    expect(click).toHaveBeenCalledTimes(1);
    fetchSpy.mockRestore();
  });

  it('全部失败时抛错，交由调用方回退逐张下载', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 404 }));

    await expect(
      downloadUrlsAsZip('all-bad.zip', [
        { name: '01.png', url: '/uploads/a.png' },
        { name: '02.png', url: '/uploads/b.png' },
      ]),
    ).rejects.toThrow('图片下载失败：404');
    expect(createObjectURL).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('签名过期（410）时按 assetId 换签后重拉，计入成功', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png', sourceUrl: '/uploads/a.png' });
    // 旧地址无论 HEAD 还是 GET 都失效：回退到旧地址必须失败，才能真正锁住换签
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('expired')) return Promise.resolve(new Response(null, { status: 410 }));
      return Promise.resolve(new Response(new Blob(['fresh'])));
    });

    const outcome = await downloadUrlsAsZip('refreshed.zip', [
      { name: '01.png', url: '/signed/expired.png', assetId: 'asset-1' },
    ]);

    expect(getAsset).toHaveBeenCalledWith('asset-1');
    // 先 HEAD 验旧签名，再 GET 换签后的地址 —— 拉取的必须是新 URL 本身
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, '/signed/expired.png', { method: 'HEAD' });
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/signed/fresh.png');
    expect(outcome.packed).toBe(1);
    expect(outcome.failed).toEqual([]);
    fetchSpy.mockRestore();
  });
});
