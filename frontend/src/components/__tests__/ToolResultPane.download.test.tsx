import { fireEvent, render, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset, message } = vi.hoisted(() => ({
  getAsset: vi.fn(),
  message: { success: vi.fn(), warning: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();
  return { ...actual, assetsApi: { get: getAsset } };
});

vi.mock('../../ui', () => ({
  useApp: () => ({ message }),
}));

import { ToolResultPane } from '../ToolResultPane';
import { ProductCardResult } from '../ToolResultCards';
import type { ToolResult } from '../toolShellTypes';

/**
 * Item 83 G5 / G6 / G8：结果栏下载不得再用裸 `<a href download>`。
 *
 * 裸锚点只在当前签名 URL 有效期内可用；页面常驻超过 TTL 后点击无反应。
 * 现在下载带 `assetId` 走 `downloadAsset`，410 时换签重试一次。
 */
function paneProps(
  overrides: Partial<ComponentProps<typeof ToolResultPane>> = {},
): ComponentProps<typeof ToolResultPane> {
  return {
    title: '商品主图',
    desc: '',
    emptyDesc: '',
    capability: 'main_image',
    submitting: false,
    results: [],
    images: [],
    onPreview: vi.fn(),
    onRegenerate: vi.fn(),
    ...overrides,
  };
}

const success: ToolResult = {
  status: 'succeeded',
  url: '/signed/expired.png',
  assetId: 'asset-1',
  modality: 'image',
};

describe('ToolResultPane 下载刷新', () => {
  beforeEach(() => {
    getAsset.mockReset();
  });

  it('单结果下载走 blob 并在 410 时按 assetId 换签', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['ok'])));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:result');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { getByRole } = render(
      <ToolResultPane {...paneProps({ results: [success], resultView: 'canvas' })} />,
    );
    fireEvent.click(getByRole('button', { name: '下载商品主图结果' }));

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/signed/fresh.png');
    fetchSpy.mockRestore();
  });

  it('多结果卡片下载按钮是 button 而非裸锚点，并逐个带 assetId', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['ok'])));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:result');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { getAllByRole, container } = render(
      <ToolResultPane
        {...paneProps({
          results: [success, { ...success, url: '/signed/second.png', assetId: 'asset-2' }],
        })}
      />,
    );
    const downloadButtons = getAllByRole('button', { name: '下载图片' });
    expect(downloadButtons).toHaveLength(2);
    expect(container.querySelector('a[download]')).toBeNull();

    fireEvent.click(downloadButtons[0]);
    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    fetchSpy.mockRestore();
  });

  it('全部刷新失败时提示错误而不是静默', async () => {
    getAsset.mockRejectedValue(new Error('gone'));
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 410 }));

    const { getByRole } = render(
      <ToolResultPane {...paneProps({ results: [success], resultView: 'canvas' })} />,
    );
    fireEvent.click(getByRole('button', { name: '下载商品主图结果' }));

    await waitFor(() => expect(message.error).toHaveBeenCalledWith('下载失败，请刷新页面后重试'));
  });
});

describe('ProductCardResult 下载刷新', () => {
  it('下载按钮带 assetId 走 downloadAsset，而非裸锚点', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['ok'])));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:product');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { getByRole, container } = render(
      <ProductCardResult
        result={{ ...success, url: '/signed/product.png', assetId: 'asset-p' }}
        title="商品换色"
        badge="换色结果"
        onPreview={() => undefined}
      />,
    );
    const button = getByRole('button', { name: '下载' });
    expect(button.tagName).toBe('BUTTON');
    expect(container.querySelector('a[download]')).toBeNull();

    fireEvent.click(button);
    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-p'));
  });
});
