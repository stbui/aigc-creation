import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminTaskListResult } from '../types';
import { ToastProvider } from '../components';

const listMock = vi.hoisted(() => vi.fn());

vi.mock('../api', () => ({
  adminTasksApi: {
    list: listMock,
  },
}));

import { useFilters } from '../useFilters';

const EMPTY_RESULT: AdminTaskListResult = {
  result: { items: [], total: 0, page: 1, pageSize: 20 },
  congestion: { queued: 0, running: 0, failedLastHour: 0, runningThreshold: 50 },
  capabilities: [],
  failureGroups: [],
};

function TestWrapper({ children }: PropsWithChildren) {
  return (
    <MemoryRouter initialEntries={['/admin/tasks']}>
      <ToastProvider>{children}</ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  listMock.mockResolvedValue(EMPTY_RESULT);
  window.history.replaceState({}, '', '/admin/tasks');
});

describe('useFilters', () => {
  it('草稿修改不请求；查询后使用新条件，且 hasFilter 只跟随已生效查询', async () => {
    const onQueryChange = vi.fn();
    const { result } = renderHook(() => useFilters({ onQueryChange }), {
      wrapper: TestWrapper,
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(listMock).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setStatus('failed');
      result.current.setCapability('main_image');
      result.current.setProject('project-1');
    });

    expect(result.current.hasFilter).toBe(false);
    expect(listMock).toHaveBeenCalledTimes(1);

    act(() => result.current.applyFilters());

    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));
    expect(onQueryChange).toHaveBeenCalledTimes(1);
    expect(result.current.hasFilter).toBe(true);
    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        pageSize: 20,
        status: 'failed',
        capability: 'main_image',
        projectId: 'project-1',
      }),
    );
  });

  it('已生效筛选不跟草稿变化，应用视图后草稿、已生效筛选与回显同步', async () => {
    const { result } = renderHook(() => useFilters(), { wrapper: TestWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.setStatus('failed'));
    expect(result.current.appliedFilters.status).toBeUndefined();
    expect(result.current.draftFilters.status).toBe('failed');
    expect(result.current.hasFilter).toBe(false);

    act(() => result.current.applyView({ status: 'running' }));
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));

    expect(result.current.appliedFilters.status).toBe('running');
    expect(result.current.draftFilters.status).toBe('running');
    expect(result.current.hasFilter).toBe(true);
    expect(result.current.appliedChips).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'status', label: '状态：执行中' })]),
    );
  });

  it('深链筛选会进入首次请求', async () => {
    function DeepLinkWrapper({ children }: PropsWithChildren) {
      return (
        <MemoryRouter
          initialEntries={['/admin/tasks?status=running&projectId=project-2&capability=video']}
        >
          <ToastProvider>{children}</ToastProvider>
        </MemoryRouter>
      );
    }

    const { result } = renderHook(() => useFilters(), { wrapper: DeepLinkWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(listMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'running',
        projectId: 'project-2',
        capability: 'video',
      }),
    );
    expect(result.current.status).toBe('running');
    expect(result.current.project).toBe('project-2');
  });

});
