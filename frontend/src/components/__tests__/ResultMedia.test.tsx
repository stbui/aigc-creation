import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../../lib/api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

vi.mock('../../hooks/useAigcLabel', () => ({
  useAigcLabel: () => ({ enabled: false, text: '', color: '', background: '' }),
}));

import { ResultMedia } from '../ResultMedia';

describe('ResultMedia 视频签名刷新', () => {
  beforeEach(() => {
    getAsset.mockReset();
  });

  it('视频 error 时先按 assetId 换一次新签名，自动重载而不是留下黑块', async () => {
    getAsset.mockResolvedValue({ signedUrl: '/uploads/videos/fresh.mp4' });
    const { container } = render(
      <ResultMedia
        url="/uploads/videos/old.mp4"
        assetId="asset-video"
        modality="video"
        alt="生成视频"
      />,
    );

    fireEvent.error(container.querySelector('video')!);

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-video'));
    await waitFor(() =>
      expect(container.querySelector('video')).toHaveAttribute('src', '/uploads/videos/fresh.mp4'),
    );
    expect(screen.queryByText('视频加载失败')).not.toBeInTheDocument();
  });

  it('刷新也失败时进入失败态，并提供「重新加载」入口', async () => {
    getAsset.mockRejectedValue(new Error('asset deleted'));
    const { container } = render(
      <ResultMedia
        url="/uploads/videos/old.mp4"
        assetId="asset-video"
        modality="video"
        alt="生成视频"
      />,
    );

    fireEvent.error(container.querySelector('video')!);

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByText('视频加载失败')).toBeVisible();
    expect(screen.getByRole('button', { name: '重新加载视频' })).toBeVisible();
  });

  it('「重新加载」会再取一次素材地址，成功后恢复播放器', async () => {
    getAsset
      .mockRejectedValueOnce(new Error('asset deleted'))
      .mockResolvedValueOnce({ signedUrl: '/uploads/videos/retried.mp4' });
    const { container } = render(
      <ResultMedia
        url="/uploads/videos/old.mp4"
        assetId="asset-video"
        modality="video"
        alt="生成视频"
      />,
    );

    fireEvent.error(container.querySelector('video')!);
    await waitFor(() => expect(screen.getByRole('button', { name: '重新加载视频' })).toBeVisible());

    fireEvent.click(screen.getByRole('button', { name: '重新加载视频' }));

    await waitFor(() => expect(getAsset).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(container.querySelector('video')).toHaveAttribute(
        'src',
        '/uploads/videos/retried.mp4',
      ),
    );
    expect(screen.queryByText('视频加载失败')).not.toBeInTheDocument();
  });

  it('无 assetId 时视频失败直接进失败态，不请求素材接口', async () => {
    const { container } = render(
      <ResultMedia url="/uploads/videos/old.mp4" modality="video" alt="生成视频" />,
    );

    fireEvent.error(container.querySelector('video')!);

    await waitFor(() => expect(screen.getByText('视频加载失败')).toBeVisible());
    expect(getAsset).not.toHaveBeenCalled();
  });
});
