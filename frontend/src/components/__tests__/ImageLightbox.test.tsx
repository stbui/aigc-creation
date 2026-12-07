import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../../lib/api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

import { ImageLightbox } from '../ImageLightbox';

const PROMPT = '清晨窗边的木质桌面，柔和自然光，极简 ins 风';

function renderLightbox(prompt?: string) {
  return render(
    <ImageLightbox
      items={[
        {
          id: 'asset-1',
          assetId: 'asset-1',
          url: '/uploads/generated/result.png',
          width: 1024,
          height: 1024,
          prompt,
        },
      ]}
      index={0}
      onIndexChange={vi.fn()}
      onClose={vi.fn()}
    />,
  );
}

describe('ImageLightbox 提示词', () => {
  it('展开完整提示词并支持复制', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderLightbox(PROMPT);

    fireEvent.click(screen.getByRole('button', { name: '查看提示词' }));
    expect(screen.getByText('生成提示词')).toBeVisible();
    expect(screen.getByText(PROMPT)).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '复制' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(PROMPT));
    expect(screen.getByRole('button', { name: '已复制' })).toBeVisible();
  });

  it('没有提示词时不渲染入口', () => {
    renderLightbox();
    expect(screen.queryByRole('button', { name: '查看提示词' })).not.toBeInTheDocument();
  });
});

describe('ImageLightbox 浏览与缩放', () => {
  function renderGallery() {
    const onIndexChange = vi.fn();
    const onClose = vi.fn();
    render(
      <ImageLightbox
        items={[
          {
            id: 'asset-1',
            assetId: 'asset-1',
            url: '/uploads/generated/one.png',
            width: 1024,
            height: 1024,
          },
          {
            id: 'asset-2',
            assetId: 'asset-2',
            url: '/uploads/generated/two.png',
            width: 1024,
            height: 1024,
          },
        ]}
        index={0}
        onIndexChange={onIndexChange}
        onClose={onClose}
      />,
    );
    return { onIndexChange, onClose };
  }

  it('支持键盘翻页、关闭与复位缩放', () => {
    const { onIndexChange, onClose } = renderGallery();
    const img = screen.getByRole('img', { name: '生成图预览' });

    fireEvent.load(img);
    fireEvent.click(img);
    expect(screen.getByRole('button', { name: '当前缩放 200%，点击适应窗口' })).toBeVisible();

    fireEvent.keyDown(window, { key: '0' });
    expect(screen.getByRole('button', { name: '适应窗口' })).toBeVisible();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenCalledWith(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('支持旋转，并且不再展示日期与图片尺寸', () => {
    const createdAt = '2026-11-03T09:00:00.000Z';
    render(
      <ImageLightbox
        items={[
          {
            id: 'asset-1',
            assetId: 'asset-1',
            url: '/uploads/generated/one.png',
            width: 1024,
            height: 768,
            createdAt,
            meta: ['自定义信息'],
          },
        ]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('自定义信息')).toBeVisible();
    expect(screen.queryByText('1024×768')).not.toBeInTheDocument();
    expect(screen.queryByText(new Date(createdAt).toLocaleString('zh-CN'))).not.toBeInTheDocument();

    const img = screen.getByRole('img', { name: '生成图预览' });
    fireEvent.load(img);
    fireEvent.click(screen.getByRole('button', { name: '顺时针旋转图片' }));
    expect(img.style.transform).toContain('rotate(90deg)');

    fireEvent.keyDown(window, { key: 'r' });
    expect(img.style.transform).toContain('rotate(180deg)');
  });

  it('Tab 焦点在查看器内循环，不穿透到背后的页面', () => {
    renderGallery();

    const close = screen.getByRole('button', { name: '关闭预览' });
    // 下载走 `downloadAsset` 后是按钮（不再是裸 `<a href download>`），焦点循环同口径
    const download = screen.getByRole('button', { name: '下载原图' });

    download.focus();
    fireEvent.keyDown(download, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    close.focus();
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(download);
  });
});

describe('ImageLightbox 签名刷新', () => {
  let createObjectURL: ReturnType<typeof vi.spyOn>;
  let revokeObjectURL: ReturnType<typeof vi.spyOn>;
  let click: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    getAsset.mockReset();
    createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lightbox');
    revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.useRealTimers();
  });

  function renderExpired() {
    return render(
      <ImageLightbox
        items={[
          {
            id: 'asset-1',
            assetId: 'asset-1',
            url: '/uploads/generated/expired.png',
            width: 1024,
            height: 1024,
          },
        ]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
  }

  it('原图 410 时换一次新签名并重新加载图片，而不是停在失败态', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/uploads/generated/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 410 }));
    renderExpired();

    const img = screen.getByRole('img', { name: '生成图预览' });
    fireEvent.error(img);

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(screen.getByRole('img', { name: '生成图预览' })).toHaveAttribute(
        'src',
        '/uploads/generated/fresh.png',
      ),
    );
    expect(screen.queryByText('原图加载失败')).not.toBeInTheDocument();
    fetchSpy.mockRestore();
  });

  it('重新加载时即使没有 410 也直接换新签名（显式重试）', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/uploads/generated/retried.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 404 }));
    renderExpired();

    fireEvent.error(screen.getByRole('img', { name: '生成图预览' }));
    // 404 不是签名问题：落在失败态，给出可点重试
    await waitFor(() => expect(screen.getByText('原图加载失败')).toBeVisible());

    fireEvent.click(screen.getByRole('button', { name: '重新加载' }));
    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() =>
      expect(screen.getByRole('img', { name: '生成图预览' })).toHaveAttribute(
        'src',
        '/uploads/generated/retried.png',
      ),
    );
    fetchSpy.mockRestore();
  });

  it('下载原图在签名过期时换新地址再取 blob', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/uploads/generated/fresh.png' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['ok'])));
    renderExpired();

    fireEvent.click(screen.getByRole('button', { name: '下载原图' }));

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-1'));
    await waitFor(() => expect(createObjectURL).toHaveBeenCalled());
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/uploads/generated/fresh.png');
    fetchSpy.mockRestore();
  });

  it('assetId 透传到查看器下载：无素材记录时回落直链', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(
      <ImageLightbox
        items={[
          {
            id: 'local:source:0',
            assetId: 'local:source:0',
            url: '/uploads/source.png',
            alt: '商品原图',
          },
        ]}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '下载原图' }));
    // 有 assetId 就走 blob 拉取；拉不到时退回直链点击
    fetchSpy.mockRejectedValue(new Error('network down'));
    getAsset.mockRejectedValue(new Error('asset not found'));
    await waitFor(() => expect(click).toHaveBeenCalled());
    fetchSpy.mockRestore();
  });
});
