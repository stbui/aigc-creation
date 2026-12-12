import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  refreshUrl: vi.fn(),
  assetSrc: vi.fn(),
}));

vi.mock('../api', () => ({
  assetsApi: { get: mocks.get, refreshUrl: mocks.refreshUrl },
  assetSrc: mocks.assetSrc,
}));

import { WorkImage } from '../Image';

describe('作品卡图片的签名刷新', () => {
  beforeEach(() => {
    mocks.get.mockReset();
    mocks.refreshUrl.mockReset();
    mocks.assetSrc.mockReset();
    mocks.assetSrc.mockImplementation(
      (asset?: { signedUrl?: string | null; sourceUrl?: string | null }) =>
        asset?.signedUrl ?? asset?.sourceUrl ?? undefined,
    );
  });

  it('带 assetId 时加载失败先按 id 换一次新签名地址', async () => {
    mocks.get.mockResolvedValue({ signedUrl: '/signed/fresh.png' });
    render(<WorkImage src="/signed/stale.png" assetId="asset-1" alt="商品主图" onOpen={vi.fn()} />);

    fireEvent.error(screen.getByRole('img', { name: '商品主图' }));

    await waitFor(() =>
      expect(screen.getByRole('img', { name: '商品主图' })).toHaveAttribute(
        'src',
        '/signed/fresh.png',
      ),
    );
    expect(mocks.get).toHaveBeenCalledWith('asset-1');
    expect(screen.queryByText('加载失败，点击重试')).not.toBeInTheDocument();
  });

  it('无 assetId 时保持原有失败态，可点击重试', () => {
    render(<WorkImage src="/signed/stale.png" alt="商品主图" onOpen={vi.fn()} />);

    fireEvent.error(screen.getByRole('img', { name: '商品主图' }));

    expect(mocks.get).not.toHaveBeenCalled();
    expect(screen.getByText('加载失败，点击重试')).toBeInTheDocument();
  });

  it('刷新也拿不到新地址时落到失败态，不无限打接口', async () => {
    mocks.get.mockResolvedValue({ signedUrl: '/signed/stale.png' });
    render(<WorkImage src="/signed/stale.png" assetId="asset-1" alt="商品主图" onOpen={vi.fn()} />);

    fireEvent.error(screen.getByRole('img', { name: '商品主图' }));

    await waitFor(() => expect(screen.getByText('加载失败，点击重试')).toBeInTheDocument());
    expect(mocks.get).toHaveBeenCalledTimes(1);
  });

  it('云端预签名地址过期时按 id 重签，而不是重取存着旧链接的素材详情', async () => {
    mocks.refreshUrl.mockResolvedValue({ url: 'https://oss.example/a.png?X-Amz-Signature=fresh' });
    render(
      <WorkImage
        src="https://oss.example/a.png?X-Amz-Signature=stale"
        assetId="asset-1"
        cloud
        alt="商品主图"
        onOpen={vi.fn()}
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: '商品主图' }));

    await waitFor(() =>
      expect(screen.getByRole('img', { name: '商品主图' })).toHaveAttribute(
        'src',
        'https://oss.example/a.png?X-Amz-Signature=fresh',
      ),
    );
    expect(mocks.refreshUrl).toHaveBeenCalledWith('asset-1');
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it('云端重签仍返回同一条过期地址时落到失败态', async () => {
    mocks.refreshUrl.mockResolvedValue({ url: 'https://oss.example/a.png?X-Amz-Signature=stale' });
    render(
      <WorkImage
        src="https://oss.example/a.png?X-Amz-Signature=stale"
        assetId="asset-1"
        cloud
        alt="商品主图"
        onOpen={vi.fn()}
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: '商品主图' }));

    await waitFor(() => expect(screen.getByText('加载失败，点击重试')).toBeInTheDocument());
    expect(mocks.refreshUrl).toHaveBeenCalledTimes(1);
  });
});

