import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  downloadAsset: vi.fn(),
  resolveDownloadUrl: vi.fn(),
  triggerDownload: vi.fn(),
  message: { error: vi.fn(), warning: vi.fn(), success: vi.fn() },
  tasks: [] as unknown[],
  onDownload: null as null | ((task: unknown) => void),
}));

vi.mock('../../../lib/download', () => ({
  downloadAsset: mocks.downloadAsset,
  resolveDownloadUrl: mocks.resolveDownloadUrl,
  triggerDownload: mocks.triggerDownload,
}));

vi.mock('../api', () => ({
  assetSrc: (asset?: { signedUrl?: string | null } | null) => asset?.signedUrl ?? undefined,
  assetThumbSrc: () => undefined,
  generateApi: { remove: vi.fn(), start: vi.fn() },
  newIdempotencyKey: () => 'idem',
  resolveModelKey: vi.fn(),
}));

vi.mock('../hooks', () => ({
  notifyCreditsChanged: vi.fn(),
  useApp: () => ({ message: mocks.message, modal: { confirm: vi.fn() } }),
  useAuth: () => ({ token: 'token-1', openLogin: vi.fn() }),
  useCapabilities: () => ({ data: { items: [] } }),
  useDocumentMeta: vi.fn(),
  useGenerateError: () => vi.fn(),
  usePollAbort: () => undefined,
  useLightboxIndex: () => ({ index: null, setIndex: vi.fn(), indexById: new Map() }),
}));

/** 依赖数组必须是稳定引用，否则页面的清空勾选 effect 会自触发成死循环 */
const STABLE_EMPTY: string[] = [];
const STABLE_CAPS: string[] = [];
const STABLE_STATUSES: string[] = [];
const STABLE_TASKS: string[] = [];
const STABLE_RANGE: null = null;

vi.mock('../useFilters', () => ({
  useWorksFilters: () => ({
    matchingTasks: mocks.tasks,
    activeFilterCount: 0,
    selectedCapabilities: STABLE_CAPS,
    selectedStatuses: STABLE_STATUSES,
    selectedTaskIds: STABLE_TASKS,
    datePreset: 'all',
    customRange: STABLE_RANGE,
    setSelectedCapabilities: vi.fn(),
  }),
}));

vi.mock('../useTasks', () => ({
  useWorksTasks: () => ({
    tasks: mocks.tasks,
    totalTasks: mocks.tasks.length,
    loading: false,
    loadingMore: false,
    error: null,
    load: vi.fn(),
    loadMore: vi.fn(),
    addPendingTask: vi.fn(),
    dropTask: vi.fn(),
  }),
}));

vi.mock('../Header', () => ({ WorksHeader: () => null }));
vi.mock('../Toolbar', () => ({ WorksToolbar: () => null }));
vi.mock('../SelectionBar', () => ({ WorksSelectionBar: () => null }));
vi.mock('../CountBar', () => ({ WorksCountBar: () => null }));
vi.mock('../LoadMore', () => ({ WorksLoadMore: () => null }));
vi.mock('../GuestState', () => ({ WorksGuestState: () => null }));
vi.mock('../EmptyState', () => ({ WorksEmptyState: () => null }));
vi.mock('../Grid', () => ({
  WorksGrid: ({
    tasks,
    onDownload,
  }: {
    tasks: { id: string }[];
    onDownload: (task: unknown) => void;
  }) => (
    <>
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onDownload(task)}>
          {`下载-${task.id}`}
        </button>
      ))}
    </>
  ),
}));

import { WorksPage } from '../page';

const imageTask = {
  id: 'task-image',
  projectId: 'project-1',
  capability: 'free_create',
  status: 'succeeded',
  createdAt: '2026-12-01T00:00:00.000Z',
  outputAsset: {
    id: 'asset-image',
    signedUrl: '/uploads/a.png?sig=old',
    sourceUrl: '/uploads/a.png',
    format: 'image/png',
    modality: 'image',
  },
};

const videoTask = {
  id: 'task-video',
  projectId: 'project-1',
  capability: 'video_create',
  status: 'succeeded',
  createdAt: '2026-12-01T00:00:00.000Z',
  outputAsset: {
    id: 'asset-video',
    signedUrl: '/uploads/v.mp4?sig=old',
    sourceUrl: '/uploads/v.mp4',
    format: 'video/mp4',
    modality: 'video',
  },
};

describe('我的作品下载入口的签名刷新', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.downloadAsset.mockResolvedValue(undefined);
    mocks.resolveDownloadUrl.mockResolvedValue('/uploads/v.mp4?sig=fresh');
    mocks.tasks = [imageTask, videoTask];
  });

  it('图片单张下载带 assetId 交给 downloadAsset，签名失效由它刷新', () => {
    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '下载-task-image' }));

    expect(mocks.downloadAsset).toHaveBeenCalledWith(
      '/uploads/a.png?sig=old',
      'free_create--image.png',
      'asset-image',
    );
  });

  it('视频先验/换签名再直链下载，不把整段视频读进内存', async () => {
    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '下载-task-video' }));

    await vi.waitFor(() =>
      expect(mocks.triggerDownload).toHaveBeenCalledWith(
        '/uploads/v.mp4?sig=fresh',
        'video_create--video.mp4',
      ),
    );
    expect(mocks.resolveDownloadUrl).toHaveBeenCalledWith('/uploads/v.mp4?sig=old', 'asset-video');
  });
});
