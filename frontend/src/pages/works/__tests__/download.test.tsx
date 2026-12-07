import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  downloadAsset: vi.fn(),
  downloadBatch: vi.fn(),
  downloadUrlsAsZip: vi.fn(),
  resolveDownloadUrl: vi.fn(),
  triggerDownload: vi.fn(),
  message: { error: vi.fn(), warning: vi.fn(), success: vi.fn() },
  tasks: [] as unknown[],
  onDownload: null as null | ((task: unknown) => void),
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
vi.mock('../SelectionBar', () => ({
  WorksSelectionBar: ({ onDownload }: { onDownload: () => void }) => (
    <button type="button" onClick={onDownload}>
      下载所选
    </button>
  ),
}));
vi.mock('../CountBar', () => ({ WorksCountBar: () => null }));
vi.mock('../LoadMore', () => ({ WorksLoadMore: () => null }));
vi.mock('../GuestState', () => ({ WorksGuestState: () => null }));
vi.mock('../EmptyState', () => ({ WorksEmptyState: () => null }));
vi.mock('../Grid', () => ({
  WorksGrid: ({
    tasks,
    onDownload,
    onToggleSelect,
  }: {
    tasks: { id: string }[];
    onDownload: (task: unknown) => void;
    onToggleSelect: (id: string) => void;
  }) => (
    <>
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onToggleSelect(task.id)}>
          {`勾选-${task.id}`}
        </button>
      ))}
      {tasks.map((task) => (
        <button key={`dl-${task.id}`} type="button" onClick={() => onDownload(task)}>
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
    mocks.downloadBatch.mockResolvedValue({ ok: 1, failed: [] });
    mocks.downloadUrlsAsZip.mockResolvedValue({ packed: 2, failed: [] });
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

  it('选中作品都没有可用输出地址时提示无可下载文件，不播报已下载 0 个', async () => {
    // 输出素材地址缺失：页面 flatMap 会把条目全丢掉
    mocks.tasks = [
      { ...imageTask, outputAsset: { ...imageTask.outputAsset, signedUrl: null, sourceUrl: null } },
    ];

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() => expect(mocks.message.warning).toHaveBeenCalledWith('没有可下载的文件'));
    expect(mocks.downloadUrlsAsZip).not.toHaveBeenCalled();
    expect(mocks.downloadBatch).not.toHaveBeenCalled();
    expect(mocks.message.success).not.toHaveBeenCalled();
    expect(mocks.downloadAsset).not.toHaveBeenCalled();
  });

  it('多选两条打包成一个 ZIP，每条带 assetId，文件名含时间戳', async () => {
    mocks.tasks = [
      imageTask,
      {
        ...imageTask,
        id: 'task-image-2',
        outputAsset: { ...imageTask.outputAsset, id: 'asset-image-2' },
      },
    ];

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image-2' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() => expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1));
    const [filename, files] = mocks.downloadUrlsAsZip.mock.calls[0] as [
      string,
      Array<{ name: string; url: string; assetId?: string }>,
    ];
    expect(filename).toMatch(/^我的作品-\d{14}\.zip$/);
    expect(files).toHaveLength(2);
    expect(files.map((file) => file.assetId)).toEqual(['asset-image', 'asset-image-2']);
    expect(mocks.message.success).toHaveBeenCalledWith('已打包下载 2 个作品');
    expect(mocks.downloadBatch).not.toHaveBeenCalled();
  });

  it('部分失败时按真实计数提示，并带上失败文件名', async () => {
    mocks.tasks = [imageTask, videoTask];
    mocks.downloadUrlsAsZip.mockResolvedValue({
      packed: 1,
      failed: [{ name: '02-video_create--video.mp4', reason: '图片下载失败：404' }],
    });

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-task-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() =>
      expect(mocks.message.warning).toHaveBeenCalledWith(
        '已打包 1 个，1 个失败',
        '02-video_create--video.mp4',
      ),
    );
    expect(mocks.message.success).not.toHaveBeenCalled();
  });

  it('视频也进同一个 ZIP：只搬字节，不转码', async () => {
    mocks.tasks = [imageTask, videoTask];

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-task-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() => expect(mocks.downloadUrlsAsZip).toHaveBeenCalledTimes(1));
    const files = mocks.downloadUrlsAsZip.mock.calls[0][1] as Array<{
      name: string;
      assetId?: string;
    }>;
    expect(files.map((file) => file.name)).toEqual([
      '01-free_create--image.png',
      '02-video_create--video.mp4',
    ]);
    expect(files.map((file) => file.assetId)).toEqual(['asset-image', 'asset-video']);
  });

  it('打包抛错时回退逐张下载并明确告知，视频走 direct 不读进内存', async () => {
    mocks.tasks = [imageTask, videoTask];
    mocks.downloadUrlsAsZip.mockRejectedValue(new Error('CORS'));
    mocks.downloadBatch.mockResolvedValue({ ok: 2, failed: [] });

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(screen.getByRole('button', { name: '勾选-task-video' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() =>
      expect(mocks.message.warning).toHaveBeenCalledWith('打包下载失败，已改为逐张下载'),
    );
    expect(mocks.downloadBatch).toHaveBeenCalledTimes(1);
    const items = mocks.downloadBatch.mock.calls[0][0] as Array<{
      assetId?: string;
      mode?: string;
      filename: string;
    }>;
    expect(items.map((item) => item.assetId)).toEqual(['asset-image', 'asset-video']);
    expect(items[0].mode).toBeUndefined();
    expect(items[1].mode).toBe('direct');
  });

  it('打包抛错且逐张也全部失败时保留 error 文案', async () => {
    mocks.tasks = [imageTask];
    mocks.downloadUrlsAsZip.mockRejectedValue(new Error('CORS'));
    mocks.downloadBatch.mockResolvedValue({
      ok: 0,
      failed: [{ filename: '01-free_create--image.png', error: '403' }],
    });

    render(
      <MemoryRouter>
        <WorksPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '勾选-task-image' }));
    fireEvent.click(await screen.findByRole('button', { name: '下载所选' }));

    await vi.waitFor(() =>
      expect(mocks.message.error).toHaveBeenCalledWith(
        '打包下载失败，已改为逐张下载，但仍全部失败（共 1 个），请刷新页面后重试',
      ),
    );
    expect(mocks.message.success).not.toHaveBeenCalled();
  });
});
