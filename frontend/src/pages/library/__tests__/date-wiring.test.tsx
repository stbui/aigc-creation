import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  useLibraryAssets: vi.fn(),
  message: { error: vi.fn(), warning: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

const STABLE: unknown[] = [];

vi.mock('../api', () => ({
  assetsApi: { upload: vi.fn(), remove: vi.fn() },
  assetSrc: () => undefined,
  assetThumbSrc: () => undefined,
  projectsApi: { list: vi.fn() },
}));

vi.mock('../useAssets', () => ({ useLibraryAssets: mocks.useLibraryAssets }));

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

vi.mock('../useProjects', () => ({
  useLibraryProjects: () => ({ projects: STABLE, refreshProjects: vi.fn() }),
}));
vi.mock('../useGroups', () => ({
  useLibraryGroups: () => ({
    groupBy: 'none',
    setGroupBy: vi.fn(),
    groupKey: null,
    setGroupKey: vi.fn(),
    projectIdParam: null,
    setProjectParam: vi.fn(),
    selectProjectGroup: vi.fn(),
    groups: STABLE,
    activeGroup: null,
    selectedProjectId: null,
    activeProject: null,
    moveTargetProjects: [],
    shown: STABLE,
  }),
}));
vi.mock('../useInfiniteScroll', () => ({ useInfiniteScroll: () => ({ current: null }) }));
vi.mock('../components', async () => ({
  ...(await import('../../../hooks/useSelection')),
  ImageLightbox: () => null,
  MobileUploadModal: () => null,
  modalityOfFormat: () => 'image',
  ImageUploadInput: () => null,
}));

/** 工具栏换成两个直接切换日期档位的按钮，验证页面把 from/to 下推给取数 hook */
vi.mock('../Toolbar', () => ({
  LibraryToolbar: ({
    onDatePresetChange,
  }: {
    onDatePresetChange: (preset: 'all' | 'today' | '7d') => void;
  }) => (
    <>
      <button type="button" onClick={() => onDatePresetChange('7d')}>
        近7天
      </button>
      <button type="button" onClick={() => onDatePresetChange('all')}>
        全部日期
      </button>
    </>
  ),
}));

vi.mock('../GroupPanel', () => ({ LibraryGroupPanel: () => null }));
vi.mock('../BatchBar', () => ({ LibraryBatchBar: () => null }));
vi.mock('../Grid', () => ({ LibraryGrid: () => null }));
vi.mock('../LoadingState', () => ({ LibraryLoadingState: () => null }));
vi.mock('../ErrorState', () => ({ LibraryErrorState: () => null }));
vi.mock('../EmptyState', () => ({ LibraryEmptyState: () => null }));
vi.mock('../MoveAssetsDialog', () => ({ LibraryMoveAssetsDialog: () => null }));
vi.mock('../ProjectManagerDialog', () => ({ LibraryProjectManagerDialog: () => null }));

import { LibraryPage } from '../page';

/**
 * 素材库日期筛选下推（Item 88 B）。
 *
 * 后端 `GET /assets` 已支持 `from` / `to`（`AssetListQueryDto` + `parseDayStart` /
 * `parseDayEnd`，两端含当天），因此前端只需把档位换算成日期后传给取数 hook。
 */
describe('素材库日期筛选接线', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useLibraryAssets.mockReturnValue({
      items: [],
      setItems: vi.fn(),
      loading: false,
      error: null,
      load: vi.fn(),
    });
  });

  it('默认档位不传日期区间', () => {
    render(<LibraryPage />);
    const calls = mocks.useLibraryAssets.mock.calls;
    const args = calls[calls.length - 1]?.[0] as { from?: string; to?: string };
    expect(args.from).toBeUndefined();
    expect(args.to).toBeUndefined();
  });

  it('选「近 7 天」后把 from/to 下推给取数 hook', () => {
    render(<LibraryPage />);
    fireEvent.click(screen.getByRole('button', { name: '近7天' }));

    const calls = mocks.useLibraryAssets.mock.calls;
    const args = calls[calls.length - 1]?.[0] as { from?: string; to?: string };
    expect(args.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(args.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(args.from).not.toBe(args.to);
  });
});
