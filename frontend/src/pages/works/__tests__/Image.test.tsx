import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  assetSrc: vi.fn(),
}));

vi.mock('../api', () => ({
  assetsApi: { get: mocks.get },
  assetSrc: mocks.assetSrc,
}));

import { WorkImage } from '../Image';

describe('作品卡图片的签名刷新', () => {
  beforeEach(() => {
    mocks.get.mockReset();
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
});
