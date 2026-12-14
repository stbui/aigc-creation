import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  downloadAsset: vi.fn(),
  downloadBatch: vi.fn(),
  downloadUrlsAsZip: vi.fn(),
  resolveDownloadUrl: vi.fn(),
  triggerDownload: vi.fn(),
  assetSrc: vi.fn(),
  message: { error: vi.fn(), warning: vi.fn(), success: vi.fn(), info: vi.fn() },
  assets: [] as unknown[],
}));

const STABLE_PROJECTS: unknown[] = [];
const STABLE_GROUPS: unknown[] = [];

vi.mock('../api', () => ({
  assetsApi: { upload: vi.fn(), remove: vi.fn() },
  assetSrc: mocks.assetSrc,
  assetThumbSrc: () => undefined,
  projectsApi: { list: vi.fn() },
}));

vi.mock('../../../lib/download', () => ({
  downloadAsset: mocks.downloadAsset,
  downloadBatch: mocks.downloadBatch,
  resolveDownloadUrl: mocks.resolveDownloadUrl,
  triggerDownload: mocks.triggerDownload,
}));

vi.mock('../../../lib/zip', () => ({
  downloadUrlsAsZip: mocks.downloadUrlsAsZip,
}));

vi.mock('../hooks', async () => ({
  ...(await import('../../../hooks/useSelection')),
  useApp: () => ({ message: mocks.message }),
  useAuth: () => ({ token: 'token-1', openLogin: vi.fn() }),
  useCapabilities: () => ({ data: { items: [] } }),
  useDocumentMeta: vi.fn(),
  useProject: () => ({ ensureProject: vi.fn() }),
  useImageUploadArea: () => ({
    inputRef: { current: null },
    open: vi.fn(),
    onInputChange: vi.fn(),
  }),
  useLightboxIndex: () => ({ index: null, setIndex: vi.fn(), indexById: new Map() }),
}));

vi.mock('../useAssets', () => ({
  useLibraryAssets: () => ({
    items: mocks.assets,
    setItems: vi.fn(),
    loading: false,
    error: null,
    load: vi.fn(),
  }),
}));
vi.mock('../useProjects', () => ({
  useLibraryProjects: () => ({ projects: STABLE_PROJECTS, refreshProjects: vi.fn() }),
}));
vi.mock('../useGroups', () => ({
  useLibraryGroups: () => ({
    groupBy: 'project',
    setGroupBy: vi.fn(),
    groupKey: null,
    setGroupKey: vi.fn(),
    projectIdParam: null,
    setProjectParam: vi.fn(),
    selectProjectGroup: vi.fn(),
    groups: STABLE_GROUPS,
    activeGroup: null,
    selectedProjectId: null,
    activeProject: null,
    moveTargetProjects: [],
    shown: mocks.assets,
  }),
}));
vi.mock('../useInfiniteScroll', () => ({ useInfiniteScroll: () => ({ current: null }) }));

vi.mock('../components', async () => ({
  ...(await import('../../../hooks/useSelection')),
  ImageLightbox: () => null,
  MobileUploadModal: () => null,
  modalityOfFormat: (format?: string | null) =>
    String(format ?? '').startsWith('video/') ? 'video' : 'image',
  ImageUploadInput: () => null,
}));

vi.mock('../Toolbar', () => ({ LibraryToolbar: () => null }));
vi.mock('../GroupPanel', () => ({ LibraryGroupPanel: () => null }));
vi.mock('../BatchBar', () => ({
  LibraryBatchBar: ({ onDownload }: { onDownload: () => void }) => (
    <button type="button" onClick={onDownload}>
      下载所选
    </button>
  ),
}));
vi.mock('../LoadingState', () => ({ LibraryLoadingState: () => null }));
vi.mock('../ErrorState', () => ({ LibraryErrorState: () => null }));
vi.mock('../EmptyState', () => ({ LibraryEmptyState: () => null }));
vi.mock('../MoveAssetsDialog', () => ({ LibraryMoveAssetsDialog: () => null }));
vi.mock('../ProjectManagerDialog', () => ({ LibraryProjectManagerDialog: () => null }));
vi.mock('../Grid', () => ({
  LibraryGrid: ({
    assets,
    onDownload,
    onToggle,
  }: {
    assets: { id: string }[];
    onDownload: (asset: unknown) => void;
    onToggle: (id: string) => void;
  }) => (
    <>
      {assets.map((asset) => (
        <button key={asset.id} type="button" onClick={() => onToggle(asset.id)}>
          {`勾选-${asset.id}`}
        </button>
      ))}
      {assets.map((asset) => (
        <button key={`dl-${asset.id}`} type="button" onClick={() => onDownload(asset)}>
          {`下载-${asset.id}`}
        </button>
      ))}
    </>
  ),
}));

import { LibraryPage } from '../page';

const imageAsset = {
  id: 'asset-image',
  projectId: 'project-1',
  ownerId: 'user-1',
  kind: 'generated',
  signedUrl: '/uploads/a.png?sig=old',
  sourceUrl: '/uploads/a.png',
  format: 'image/png',
  sizeBytes: 1024,
  createdAt: '2026-12-01T00:00:00.000Z',
};

const videoAsset = {
  ...imageAsset,
  id: 'asset-video',
  signedUrl: '/uploads/v.mp4?sig=old',
  sourceUrl: '/uploads/v.mp4',
  format: 'video/mp4',
};

describe('素材库下载入口的签名刷新', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.downloadAsset.mockResolvedValue(undefined);
    mocks.downloadBatch.mockResolvedValue({ ok: 1, failed: [] });
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 2, failed: [] });
    mocks.resolveDownloadUrl.mockResolvedValue('/uploads/v.mp4?sig=fresh');
    mocks.assetSrc.mockImplementation(
      (asset?: { signedUrl?: string | null }) => asset?.signedUrl ?? undefined,
    );
    mocks.assets = [imageAsset, videoAsset];
  });

  it('图片素材带 assetId 交给 downloadAsset 现取签名', () => {
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '下载-asset-image' }));

    expect(mocks.downloadAsset).toHaveBeenCalledWith(
      '/uploads/a.png?sig=old',
      'asset-image.png',
      'asset-image',
    );
  });

  it('视频素材先换签名再直链下载', async () => {
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '下载-asset-video' }));

    await waitFor(() =>
      expect(mocks.triggerDownload).toHaveBeenCalledWith(
        '/uploads/v.mp4?sig=fresh',
        'asset-video.mp4',
      ),
    );
    expect(mocks.resolveDownloadUrl).toHaveBeenCalledWith('/uploads/v.mp4?sig=old', 'asset-video');
  });

  it('选中项都没有可用地址时提示无可下载文件，不播报已下载 0 张', async () => {
    // 勾选后地址在被删 / 未签名时为空 —— 页面 flatMap 会把条目全丢掉
    mocks.assets = [{ ...imageAsset, signedUrl: null, sourceUrl: null }];
    mocks.assetSrc.mockReturnValue(undefined);
    render(<LibraryPage />);
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.message.warning).toHaveBeenCalledWith('没有可下载的文件'));
    expect(mocks.downloadUrlsAsZip).not.toHaveBeenCalled();
    expect(mocks.downloadBatch).not.toHaveBeenCalled();
    expect(mocks.message.success).not.toHaveBeenCalled();
    expect(mocks.downloadAsset).not.toHaveBeenCalled();
  });

  it('多选两条打包成一个 ZIP，每条带 assetId，文件名含时间戳', async () => {
    // 再加一张图片，凑够两条图片 + 一条视频
    const secondImage = { ...imageAsset, id: 'asset-second', signedUrl: '/uploads/b.png?sig=old' };
    mocks.assets = [imageAsset, secondImage, videoAsset];
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-second' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1));
    const [filename, files] = mocks.downloadUrlsAsZip.mock.calls[0] as [
      string,
      Array<{ name: string; url: string; assetId?: string }>,
    ];
    expect(filename).toMatch(/^素材库-\d{14}\.zip$/);
    expect(files).toHaveLength(2);
    expect(files.map((file) => file.assetId)).toEqual(['asset-image', 'asset-second']);
    expect(files.map((file) => file.name)).toEqual(['01-asset-image.png', '02-asset-second.png']);
    expect(mocks.message.success).toHaveBeenCalledWith('已打包下载 2 张素材');
    // 打包成功后不再触发逐张链路
    expect(mocks.downloadBatch).not.toHaveBeenCalled();
    expect(mocks.downloadAsset).not.toHaveBeenCalled();
  });

  it('部分失败时按真实计数提示，并带上失败文件名', async () => {
    const secondImage = { ...imageAsset, id: 'asset-second', signedUrl: '/uploads/b.png?sig=old' };
    mocks.assets = [imageAsset, secondImage];
    mocks.downloadUrlsAsZip.mockResolvedValue({
      packed: 1,
      failed: [{ name: '02-asset-second.png', reason: '图片下载失败：404' }],
    });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-second' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() =>
      expect(mocks.message.warning).toHaveBeenCalledWith(
        '已打包 1 张，1 张失败',
        '02-asset-second.png',
      ),
    );
    expect(mocks.message.success).not.toHaveBeenCalled();
  });

  it('全部失败时提示打包前就抛错，回退逐张并明确告知', async () => {
    const secondImage = { ...imageAsset, id: 'asset-second', signedUrl: '/uploads/b.png?sig=old' };
    mocks.assets = [imageAsset, secondImage];
    mocks.downloadUrlsAsZip.mockRejectedValue(new Error('图片下载失败：404'));
    mocks.downloadBatch.mockResolvedValue({ ok: 2, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-second' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() =>
      expect(mocks.message.warning).toHaveBeenCalledWith('打包下载失败，已改为逐张下载'),
    );
    expect(mocks.downloadBatch).toHaveBeenCalledTimes(1);
    const items = mocks.downloadBatch.mock.calls[0][0] as Array<{
      filename: string;
      assetId?: string;
    }>;
    expect(items.map((item) => item.assetId)).toEqual(['asset-image', 'asset-second']);
    expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1);
  });

  it('打包抛错且逐张也全部失败时保留 error 文案', async () => {
    mocks.assets = [imageAsset];
    mocks.downloadUrlsAsZip.mockRejectedValue(new Error('CORS'));
    mocks.downloadBatch.mockResolvedValue({
      ok: 0,
      failed: [{ filename: 'asset-image.png', error: '403' }],
    });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() =>
      expect(mocks.message.error).toHaveBeenCalledWith(
        '打包下载失败，已改为逐张下载，但仍全部失败（共 1 张），请刷新页面后重试',
      ),
    );
    expect(mocks.message.success).not.toHaveBeenCalled();
  });

  it('视频不进 ZIP：与图片同选时只打包图片，视频逐条直链', async () => {
    mocks.assets = [imageAsset, videoAsset];
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 1, failed: [] });
    mocks.downloadBatch.mockResolvedValue({ ok: 1, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1));
    const files = mocks.downloadUrlsAsZip.mock.calls[0][1] as Array<{ name: string }>;
    expect(files.map((file) => file.name)).toEqual(['01-asset-image.png']);
    await waitFor(() => expect(mocks.downloadBatch).toHaveBeenCalledTimes(1));
    const videos = mocks.downloadBatch.mock.calls[0][0] as Array<{
      filename: string;
      mode?: string;
    }>;
    expect(videos.map((item) => item.filename)).toEqual(['asset-video.mp4']);
    expect(videos.every((item) => item.mode === 'direct')).toBe(true);
  });

  it('只选图片：照旧打一个 ZIP，不触发逐张链路', async () => {
    mocks.assets = [imageAsset];
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 1, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.message.success).toHaveBeenCalledWith('已打包下载 1 张素材'));
    const files = mocks.downloadUrlsAsZip.mock.calls[0][1] as Array<{ name: string }>;
    expect(files.map((file) => file.name)).toEqual(['01-asset-image.png']);
    expect(mocks.downloadBatch).not.toHaveBeenCalled();
  });

  it('只选视频：不打 ZIP，逐条直链下载并按真实计数播报', async () => {
    mocks.assets = [videoAsset];
    mocks.downloadBatch.mockResolvedValue({ ok: 1, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.message.success).toHaveBeenCalledWith('已开始下载 1 个视频'));
    expect(mocks.downloadUrlsAsZip).not.toHaveBeenCalled();
    expect(mocks.downloadBatch).toHaveBeenCalledTimes(1);
    const videos = mocks.downloadBatch.mock.calls[0][0] as Array<{
      filename: string;
      assetId?: string;
      mode?: string;
    }>;
    expect(videos).toHaveLength(1);
    expect(videos[0]).toMatchObject({
      filename: 'asset-video.mp4',
      assetId: 'asset-video',
      mode: 'direct',
    });
  });

  it('图片 + 视频混合时提示里两类数字都出现', async () => {
    const secondImage = { ...imageAsset, id: 'asset-second', signedUrl: '/uploads/b.png?sig=old' };
    mocks.assets = [imageAsset, secondImage, videoAsset];
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 2, failed: [] });
    mocks.downloadBatch.mockResolvedValue({ ok: 1, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-second' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() =>
      expect(mocks.message.success).toHaveBeenCalledWith('已打包 2 张图片，1 个视频已开始单独下载'),
    );
    const files = mocks.downloadUrlsAsZip.mock.calls[0][1] as Array<{ name: string }>;
    expect(files.map((file) => file.name)).toEqual(['01-asset-image.png', '02-asset-second.png']);
    const videos = mocks.downloadBatch.mock.calls[0][0] as Array<{
      filename: string;
      mode?: string;
    }>;
    expect(videos.map((item) => item.filename)).toEqual(['asset-video.mp4']);
    expect(videos.every((item) => item.mode === 'direct')).toBe(true);
  });

  it('ZIP 抛错回退逐张时视频仍走 direct，不回退成读内存', async () => {
    mocks.assets = [imageAsset, videoAsset];
    mocks.downloadUrlsAsZip.mockRejectedValue(new Error('CORS'));
    /* 第一次调用：图片回退逐张；第二次调用：视频直链 */
    mocks.downloadBatch
      .mockResolvedValueOnce({ ok: 1, failed: [] })
      .mockResolvedValueOnce({ ok: 1, failed: [] });
    render(<LibraryPage />);

    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-asset-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await waitFor(() => expect(mocks.downloadBatch).toHaveBeenCalledTimes(2));
    const imageItems = mocks.downloadBatch.mock.calls[0][0] as Array<{ mode?: string }>;
    expect(imageItems.every((item) => item.mode === undefined)).toBe(true);
    const videoItems = mocks.downloadBatch.mock.calls[1][0] as Array<{
      filename: string;
      mode?: string;
    }>;
    expect(videoItems.map((item) => item.filename)).toEqual(['asset-video.mp4']);
    expect(videoItems.every((item) => item.mode === 'direct')).toBe(true);
  });
});
