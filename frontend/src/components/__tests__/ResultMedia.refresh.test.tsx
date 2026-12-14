import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset, refreshAssetUrl } = vi.hoisted(() => ({
  getAsset: vi.fn(),
  refreshAssetUrl: vi.fn(),
}));

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();
  return { ...actual, assetsApi: { get: getAsset, refreshUrl: refreshAssetUrl } };
});

vi.mock('../../hooks/useAigcLabel', () => ({
  useAigcLabel: () => ({ enabled: false, text: 'AI 生成' }),
}));

import { ResultMedia } from '../ResultMedia';

/**
 * ResultMedia 的签名刷新（Item 83 G9）。
 *
 * 产出地址是带时效的签名 URL：页面停留超过 TTL 后 `<img>` 会加载失败。
 * 组件在拿到 `assetId` 时按 id 换一次签名重试 —— 这里锁住四条边界：
 *   1. 410 触发换签，并用新地址重渲染；
 *   2. 非 410 / 非 40104 的失败不换签，直接落到灰块；
 *   3. 云端预签名地址（OSS 过期返回 403）直接按 id 重签，不先请求原地址；
 *   4. 没有 assetId 时不做任何刷新请求。
 */
describe('ResultMedia 签名失效刷新', () => {
  beforeEach(() => {
    getAsset.mockReset();
    refreshAssetUrl.mockReset();
    refreshAssetUrl.mockResolvedValue({ url: null });
  });

  it('410 时按素材 id 换签，并用新地址重新渲染', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 410 }));

    const { container } = render(
      <ResultMedia url="/signed/expired.png" assetId="asset-1" alt="结果图" />,
    );
    const img = container.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/signed/expired.png');

    fireEvent.error(img);

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('src')).toBe('/signed/fresh.png'),
    );
    expect(container.querySelector('img')!.getAttribute('data-broken')).toBeNull();
    fetchSpy.mockRestore();
  });

  it('业务码 40104 同样视为可刷新的失效', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ code: 40104 }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { container } = render(
      <ResultMedia url="/signed/expired.png" assetId="asset-1" alt="结果图" />,
    );
    fireEvent.error(container.querySelector('img')!);

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('src')).toBe('/signed/fresh.png'),
    );
    fetchSpy.mockRestore();
  });

  it('云端预签名地址 403 时按素材 id 重签，不再请求原地址', async () => {
    refreshAssetUrl.mockResolvedValue({
      url: 'https://oss.example/a.png?X-Amz-Signature=fresh',
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { container } = render(
      <ResultMedia
        url="https://oss.example/a.png?X-Amz-Signature=stale"
        assetId="asset-1"
        alt="结果图"
      />,
    );
    fireEvent.error(container.querySelector('img')!);

    await waitFor(() => expect(refreshAssetUrl).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('src')).toBe(
        'https://oss.example/a.png?X-Amz-Signature=fresh',
      ),
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('非签名相关的失败不换签，直接显示破图灰块', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 500 }));

    const { container } = render(
      <ResultMedia url="/signed/broken.png" assetId="asset-1" alt="结果图" />,
    );
    fireEvent.error(container.querySelector('img')!);

    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('data-broken')).toBe('1'),
    );
    expect(getAsset).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('没有 assetId 时一次都不请求刷新', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { container } = render(<ResultMedia url="/signed/plain.png" alt="结果图" />);
    fireEvent.error(container.querySelector('img')!);

    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('data-broken')).toBe('1'),
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getAsset).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('换签请求失败时落到破图灰块，不无限重试', async () => {
    getAsset.mockRejectedValue(new Error('network down'));
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 410 }));

    const { container } = render(
      <ResultMedia url="/signed/expired.png" assetId="asset-1" alt="结果图" />,
    );
    fireEvent.error(container.querySelector('img')!);

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('data-broken')).toBe('1'),
    );
    expect(getAsset).toHaveBeenCalledTimes(1);
    fetchSpy.mockRestore();
  });

  it('换签成功后再次失败不再请求第二次', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 410 }));

    const { container } = render(
      <ResultMedia url="/signed/expired.png" assetId="asset-1" alt="结果图" />,
    );
    fireEvent.error(container.querySelector('img')!);
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('src')).toBe('/signed/fresh.png'),
    );

    // 新签名同样过期：仍只换过一次签，直接落灰块，不再叠加请求
    fireEvent.error(container.querySelector('img')!);
    await waitFor(() =>
      expect(container.querySelector('img')!.getAttribute('data-broken')).toBe('1'),
    );
    expect(getAsset).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    fetchSpy.mockRestore();
  });
});
