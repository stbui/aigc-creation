import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import type { AdminTaskRow } from '../types';

const { copyText } = vi.hoisted(() => ({ copyText: vi.fn() }));

vi.mock('../../../../lib/clipboard', () => ({ copyText }));

vi.mock('../api', () => ({
  assetThumbUrl: (url: string) => url,
}));

vi.mock('../hooks', () => {
  const toast = { success: vi.fn(), error: vi.fn() };
  return { useToast: () => toast };
});

import { useTaskTableColumns } from '../TaskTableColumns';

const BASE_TASK: AdminTaskRow = {
  id: 'task-1',
  capability: 'main_image',
  capabilityName: '主图生成',
  status: 'failed',
  errorCode: 'MODEL_ERROR',
  creditCost: 10,
  retriedFromId: null,
  user: { id: 'user-1', email: 'user@example.com' },
  project: { id: 'project-1', name: '项目一' },
  durationMs: 1500,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:01.500Z',
  thumbnailUrl: null,
};

function renderOps(
  task: AdminTaskRow,
  can: (permission: string) => boolean,
  onAction = vi.fn(),
  onOpenDetail = vi.fn(),
) {
  const { result } = renderHook(() =>
    useTaskTableColumns({ can, onOpenDetail, onAction }),
  );
  const taskColumn = result.current.find((column) => column.key === 'task');
  const userColumn = result.current.find((column) => column.key === 'user');
  const ops = result.current.find((column) => column.key === 'ops');
  if (!taskColumn?.render || !userColumn?.render || !ops?.render) {
    throw new Error('任务、用户或操作列未定义');
  }
  render(
    <MemoryRouter>
      {taskColumn.render(task, 0)}
      {userColumn.render(task, 0)}
      {ops.render(task, 0)}
    </MemoryRouter>,
  );
  return { onAction, onOpenDetail };
}

describe('任务表格操作列', () => {
  it('失败任务平铺显示详情、重试与删除，并交给确认流程', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    renderOps(BASE_TASK, () => true, onAction);

    expect(screen.getByRole('button', { name: '详情' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '删除任务 task-1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '终止' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '重试' }));
    expect(onAction).toHaveBeenCalledWith('retry', BASE_TASK);

    await user.click(screen.getByRole('button', { name: '删除任务 task-1' }));
    expect(onAction).toHaveBeenCalledWith('delete', BASE_TASK);
  });

  it('运行中任务按权限显示终止，不显示重试或删除', () => {
    renderOps(
      { ...BASE_TASK, status: 'running', errorCode: null },
      (permission) => permission === 'task.cancel',
    );

    expect(screen.getByRole('button', { name: '终止' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /删除任务/ })).not.toBeInTheDocument();
  });

  it('无操作权限时终态任务仍保留详情入口', () => {
    renderOps({ ...BASE_TASK, status: 'succeeded', errorCode: null }, () => false);

    expect(screen.getByRole('button', { name: '详情' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '终止' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /删除任务/ })).not.toBeInTheDocument();
  });

  it('42206 结果不明任务不显示重试，改为引导核对生成账单', () => {
    renderOps({ ...BASE_TASK, errorCode: '42206' }, () => true);

    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    const link = screen.getByRole('link', { name: '核对生成账单' });
    expect(link).toHaveAttribute('href', '/admin/billing-orders?taskId=task-1');
  });

  it('点击任务 ID 复制完整 id，点击用户邮箱按邮箱筛选', async () => {
    const user = userEvent.setup();
    renderOps(BASE_TASK, () => true);

    copyText.mockResolvedValue(true);
    await user.click(screen.getByRole('button', { name: '复制任务 ID task-1' }));
    expect(copyText).toHaveBeenCalledWith('task-1');

    expect(screen.getByRole('link', { name: 'user@example.com' })).toHaveAttribute(
      'href',
      '/admin/tasks?email=user%40example.com',
    );
  });
});
