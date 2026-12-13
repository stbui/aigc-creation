import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { startMock, pollMock, ensureProjectMock, reportErrorMock } = vi.hoisted(() => ({
  startMock: vi.fn(),
  pollMock: vi.fn(),
  ensureProjectMock: vi.fn(),
  reportErrorMock: vi.fn(),
}));

vi.mock('../../lib/api', () => ({
  generateApi: { start: startMock },
  newIdempotencyKey: vi.fn(() => 'key-1'),
  ApiError: class ApiError extends Error {
    status = 500;
  },
}));
vi.mock('../useProject', () => ({ useProject: () => ({ ensureProject: ensureProjectMock }) }));
vi.mock('../useGenerateError', () => ({ useGenerateError: () => reportErrorMock }));
vi.mock('../useTaskPoller', () => ({ useTaskPoller: () => pollMock }));
vi.mock('../../lib/models', () => ({ resolveModelKey: vi.fn().mockResolvedValue('model-1') }));
vi.mock('../../context/CreditsContext', () => ({ notifyCreditsChanged: vi.fn() }));
vi.mock('../../ui', () => ({ useApp: () => ({ message: { success: vi.fn(), error: vi.fn() } }) }));

afterEach(() => vi.clearAllMocks());

import { useToolTask } from '../useToolTask';

const INPUT = [{ id: 'asset-1', name: 'asset-1.png', url: '/uploads/asset-1.png' }];

beforeEach(() => {
  ensureProjectMock.mockResolvedValue('project-1');
  startMock.mockResolvedValue({ taskId: 'task-1' });
});

describe('useToolTask generation guards', () => {
  it('换图 invalidate 会清理结果，并阻止旧轮询完成覆盖新状态', async () => {
    let resolvePoll!: (value: { status: 'succeeded'; url: string }) => void;
    pollMock.mockReturnValue(
      new Promise((resolve) => {
        resolvePoll = resolve;
      }),
    );
    const { result } = renderHook(() =>
      useToolTask({ capability: 'matting', successMessage: 'ok' }),
    );

    let runPromise: Promise<void>;
    await act(async () => {
      runPromise = result.current.run(INPUT, {});
    });
    expect(result.current.submitting).toBe(true);

    act(() => result.current.invalidate());
    expect(result.current.result).toBeNull();
    act(() => resolvePoll({ status: 'succeeded', url: '/uploads/old.png' }));
    await act(async () => {
      await runPromise;
    });
    expect(result.current.result).toBeNull();
  });

  it('提交新输入会使旧 run 失效，只有新 run 的结果可见', async () => {
    const polls: Array<(value: { status: 'succeeded'; url: string }) => void> = [];
    pollMock.mockImplementation(() => new Promise((resolve) => polls.push(resolve)));
    startMock.mockResolvedValueOnce({ taskId: 'old' }).mockResolvedValueOnce({ taskId: 'new' });
    const { result } = renderHook(() =>
      useToolTask({ capability: 'matting', successMessage: 'ok' }),
    );
    let oldRun!: Promise<void>;
    let newRun!: Promise<void>;
    await act(async () => {
      oldRun = result.current.run(INPUT, { input: 'old' });
    });
    await act(async () => {
      newRun = result.current.run(
        [{ id: 'asset-2', name: 'asset-2.png', url: '/uploads/asset-2.png' }],
        { input: 'new' },
      );
    });
    act(() => polls[0]({ status: 'succeeded', url: '/uploads/old.png' }));
    await act(async () => {
      await oldRun;
    });
    expect(result.current.result).toBeNull();
    act(() => polls[1]({ status: 'succeeded', url: '/uploads/new.png' }));
    await act(async () => {
      await newRun;
    });
    expect(result.current.result).toMatchObject({ url: '/uploads/new.png' });
  });

  it('重试使用新的 run，旧结果不会残留', async () => {
    pollMock
      .mockResolvedValueOnce({ status: 'failed', errorCode: 'X' })
      .mockResolvedValueOnce({ status: 'succeeded', url: '/uploads/retry.png' });
    const { result } = renderHook(() =>
      useToolTask({ capability: 'matting', successMessage: 'ok' }),
    );
    await act(async () => {
      await result.current.run(INPUT, { attempt: 1 });
    });
    expect(result.current.result).toMatchObject({ status: 'failed' });
    await act(async () => {
      await result.current.run(INPUT, { attempt: 2 });
    });
    expect(result.current.result).toMatchObject({ status: 'succeeded', url: '/uploads/retry.png' });
  });
});
