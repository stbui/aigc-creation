import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  downloadAsset: vi.fn(),
  resolveDownloadUrl: vi.fn(),
  triggerDownload: vi.fn(),
  assetSrc: vi.fn(),
  message: { error: vi.fn(), warning: vi.fn(), success: vi.fn(), info: vi.fn() },
  assets: [] as unknown[],
  selectedIds: [] as string[],
}));

const STABLE_PROJECTS: unknown[] = [];
const STABLE_GROUPS: unknown[] = [];
const STABLE_IDS: string[] = [];

vi.mock('../api', () => ({
  assetsApi: { upload: vi.fn(), remove: vi.fn() },
  assetSrc: mocks.assetSrc,
  assetThumbSrc: () => undefined,
  projectsApi: { list: vi.fn() },
}));

vi.mock('../../../lib/download', () => ({
  downloadAsset: mocks.downloadAsset,
  resolveDownloadUrl: mocks.resolveDownloadUrl,
  triggerDownload: mocks.triggerDownload,
}));

vi.mock('../hooks', () => ({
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

vi.mock('../components', () => ({
  ImageLightbox: () => null,
  MobileUploadModal: () => null,
  modalityOfFormat: (format?: string | null) =>
    String(format ?? '').startsWith('video/') ? 'video' : 'image',
  ImageUploadInput: () => null,
}));

vi.mock('../Toolbar', () => ({ LibraryToolbar: () => null }));
vi.mock('../GroupPanel', () => ({ LibraryGroupPanel: () => null }));
vi.mock('../BatchBar', () => ({ LibraryBatchBar: () => null }));
vi.mock('../LoadingState', () => ({ LibraryLoadingState: () => null }));
vi.mock('../ErrorState', () => ({ LibraryErrorState: () => null }));
vi.mock('../EmptyState', () => ({ LibraryEmptyState: () => null }));
vi.mock('../MoveAssetsDialog', () => ({ LibraryMoveAssetsDialog: () => null }));
vi.mock('../ProjectManagerDialog', () => ({ LibraryProjectManagerDialog: () => null }));
vi.mock('../Grid', () => ({
  LibraryGrid: ({
    assets,
    onDownload,
  }: {
    assets: { id: string }[];
    onDownload: (asset: unknown) => void;
  }) => (
    <>
      {assets.map((asset) => (
        <button key={asset.id} type="button" onClick={() => onDownload(asset)}>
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
    mocks.resolveDownloadUrl.mockResolvedValue('/uploads/v.mp4?sig=fresh');
    mocks.assetSrc.mockImplementation(
      (asset?: { signedUrl?: string | null }) => asset?.signedUrl ?? undefined,
    );
    mocks.assets = [imageAsset, videoAsset];
    mocks.selectedIds = STABLE_IDS;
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
});
