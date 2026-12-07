import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAsset } = vi.hoisted(() => ({ getAsset: vi.fn() }));

vi.mock('../../../lib/api', () => ({
  assetsApi: { get: getAsset },
  toAbsoluteUrl: (url?: string | null) => url ?? null,
}));

import type { CapabilityParam } from '../constants';
import { VideoResultPane } from '../ResultPane';

const params: CapabilityParam[] = [
  {
    key: 'resolution',
    label: '分辨率',
    type: 'enum',
    options: [{ value: '1080P', label: '1080P' }],
  },
];

describe('VideoResultPane', () => {
  beforeEach(() => {
    getAsset.mockReset();
  });

  it('成功态用 video 播放真实结果，并提供一键下载', () => {
    const { container } = render(
      <VideoResultPane
        source={null}
        submitting={false}
        params={params}
        submittedValues={{ resolution: '1080P' }}
        currentValues={{ resolution: '720P' }}
        result={{
          status: 'succeeded',
          url: '/uploads/generated-video.mp4',
          modality: 'video',
          durationMs: 10_000,
        }}
      />,
    );

    const video = container.querySelector('video');
    expect(video).toHaveAttribute('src', '/uploads/generated-video.mp4');
    expect(video).toHaveAttribute('controls');
    expect(screen.getByRole('button', { name: '一键下载' })).toBeInTheDocument();
    expect(screen.getByText('1080P')).toBeInTheDocument();
  });

  it('视频结果把 assetId 透传给 ResultMedia，签名过期时播放器可自愈', () => {
    getAsset.mockResolvedValue({ signedUrl: '/uploads/generated-video-fresh.mp4' });
    const { container } = render(
      <VideoResultPane
        source={null}
        submitting={false}
        params={params}
        submittedValues={{ resolution: '1080P' }}
        currentValues={{ resolution: '1080P' }}
        result={{
          status: 'succeeded',
          url: '/uploads/generated-video.mp4',
          assetId: 'asset-video',
          modality: 'video',
        }}
      />,
    );

    fireEvent.error(container.querySelector('video')!);

    expect(getAsset).toHaveBeenCalledWith('asset-video');
  });

  it('下载走 downloadAsset：签名过期时换新地址再取 blob，而不是裸链接', async () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:video');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    getAsset.mockResolvedValue({ signedUrl: '/uploads/generated-video-fresh.mp4' });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 410 }))
      .mockResolvedValueOnce(new Response(new Blob(['mp4'])));

    render(
      <VideoResultPane
        source={null}
        submitting={false}
        params={params}
        submittedValues={{ resolution: '1080P' }}
        currentValues={{ resolution: '1080P' }}
        result={{
          status: 'succeeded',
          url: '/uploads/generated-video.mp4',
          assetId: 'asset-video',
          modality: 'video',
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '一键下载' }));

    await waitFor(() => expect(getAsset).toHaveBeenCalledWith('asset-video'));
    await waitFor(() => expect(createObjectURL).toHaveBeenCalled());
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/uploads/generated-video-fresh.mp4');
    expect(click).toHaveBeenCalled();

    fetchSpy.mockRestore();
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
    click.mockRestore();
  });

  it('失败态展示可读原因，不伪造视频结果', () => {
    const { container } = render(
      <VideoResultPane
        source={null}
        submitting={false}
        params={params}
        submittedValues={{}}
        currentValues={{ resolution: '1080P' }}
        result={{ status: 'failed', errorCode: '42204' }}
      />,
    );

    expect(screen.getByText('视频生成失败')).toBeInTheDocument();
    expect(screen.getByText('暂无可用模型通道，本次未生成视频（积分已退回）')).toBeInTheDocument();
    expect(container.querySelector('video')).not.toBeInTheDocument();
  });
});
