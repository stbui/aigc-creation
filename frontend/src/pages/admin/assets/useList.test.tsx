import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestQueryProvider } from '~/test/TestQueryProvider';

import type { AdminAssetListResult } from './types';

const listMock = vi.hoisted(() => vi.fn());
const navigateMock = vi.hoisted(() => ({ go: (_url: string) => {} }));

vi.mock('./api', () => ({ adminAssetsApi: { list: listMock } }));
vi.mock('~/hooks/useCapabilities', () => ({
  useCapabilities: () => ({ data: { items: [] }, loading: false, error: null }),
}));

import { useList } from './useList';

const EMPTY_RESULT: AdminAssetListResult = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 60,
};

function NavigationDriver() {
  const navigate = useNavigate();
  navigateMock.go = navigate;
  return null;
}

function Wrapper({
  children,
  initialEntry = '/admin/assets',
}: PropsWithChildren<{ initialEntry?: string }>) {
  return (
    <MemoryRouter initialEntries={[initialEntry]}>
      <TestQueryProvider>
        <NavigationDriver />
        {children}
      </TestQueryProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  listMock.mockResolvedValue(EMPTY_RESULT);
  navigateMock.go = () => {};
});

describe('assets useList', () => {
  it('首次请求包含深链的 capability、email、from、to，且结束日期覆盖整天', async () => {
    const { result } = renderHook(() => useList(), {
      wrapper: ({ children }) => (
        <Wrapper initialEntry="/admin/assets?capability=free_create&email=a%40example.com&from=2026-12-01&to=2026-12-04">
          {children}
        </Wrapper>
      ),
    });

    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1));
    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        capability: 'free_create',
        email: 'a@example.com',
        from: '2026-11-30T16:00:00.000Z',
        to: '2026-12-04T15:59:59.999Z',
      }),
    );
    expect(result.current.capability).toBe('free_create');
    expect(result.current.email).toBe('a@example.com');
  });

  it('浏览器历史回读非 q 条件，并同步草稿与查询请求', async () => {
    const { result } = renderHook(() => useList(), { wrapper: Wrapper });
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1));

    act(() =>
      navigateMock.go(
        '/admin/assets?capability=video&email=next%40example.com&from=2026-12-02&to=2026-12-03',
      ),
    );
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));
    expect(result.current.capability).toBe('video');
    expect(result.current.email).toBe('next@example.com');
    expect(result.current.from).toBe('2026-12-02');
    expect(result.current.to).toBe('2026-12-03');
    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        capability: 'video',
        email: 'next@example.com',
        to: '2026-12-03T15:59:59.999Z',
      }),
    );
  });
});
