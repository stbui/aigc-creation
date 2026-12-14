import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { StatsOverview } from '../../../types/api';

const mocks = vi.hoisted(() => ({ overview: vi.fn() }));

vi.mock('../api', () => ({
  statsApi: { overview: mocks.overview },
  assetThumbUrl: () => '',
}));

import { useOverview } from '../hooks';

function statsOf(totalTasks: number): StatsOverview {
  return { totalTasks } as unknown as StatsOverview;
}

function deferred() {
  let resolve!: (value: StatsOverview) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<StatsOverview>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('工作台统计取数', () => {
  it('未登录不发请求，也不进入加载态', () => {
    const { result } = renderHook(() => useOverview(null));

    expect(mocks.overview).not.toHaveBeenCalled();
    expect(result.current.store.getState()).toEqual({ loading: false, error: false, stats: null });
  });

  it('登录后自动拉取，成功后清空加载态', async () => {
    const request = deferred();
    mocks.overview.mockReturnValue(request.promise);

    const { result } = renderHook(() => useOverview('token-1'));
    expect(result.current.store.getState().loading).toBe(true);

    await act(async () => request.resolve(statsOf(3)));

    expect(result.current.store.getState()).toEqual({
      loading: false,
      error: false,
      stats: statsOf(3),
    });
  });

  it('重试时旧请求晚到不覆盖新结果', async () => {
    const first = deferred();
    const second = deferred();
    mocks.overview.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useOverview('token-1'));
    act(() => void result.current.load());

    // 后发的请求先返回：页面应停在新结果上，旧响应到达时保持不动。
    await act(async () => second.resolve(statsOf(2)));
    await act(async () => first.resolve(statsOf(1)));

    expect(result.current.store.getState()).toEqual({
      loading: false,
      error: false,
      stats: statsOf(2),
    });
  });

  it('卸载后晚到的响应不写回 store', async () => {
    const request = deferred();
    mocks.overview.mockReturnValue(request.promise);

    const { result, unmount } = renderHook(() => useOverview('token-1'));
    const { store } = result.current;
    unmount();

    await act(async () => request.resolve(statsOf(9)));

    expect(store.getState()).toEqual({ loading: true, error: false, stats: null });
  });

  it('失败落错误态，重试成功后恢复', async () => {
    const failure = deferred();
    const retry = deferred();
    mocks.overview.mockReturnValueOnce(failure.promise).mockReturnValueOnce(retry.promise);

    const { result } = renderHook(() => useOverview('token-1'));
    await act(async () => failure.reject(new Error('统计接口失败')));

    expect(result.current.store.getState()).toEqual({ loading: false, error: true, stats: null });

    act(() => void result.current.load());
    await act(async () => retry.resolve(statsOf(5)));

    expect(result.current.store.getState()).toEqual({
      loading: false,
      error: false,
      stats: statsOf(5),
    });
  });
});
