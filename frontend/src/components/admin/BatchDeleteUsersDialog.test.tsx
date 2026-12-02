import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BATCH_DELETE_LIMIT, BatchDeleteUsersDialog } from './BatchDeleteUsersDialog';

describe('BatchDeleteUsersDialog', () => {
  it('显示通用确认文案，无需输入确认词即可提交', async () => {
    const onConfirm = vi.fn();
    render(
      <BatchDeleteUsersDialog
        count={2}
        loading={false}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: '批量删除' });
    expect(screen.queryByLabelText('删除确认词')).not.toBeInTheDocument();
    expect(confirm).toBeEnabled();
    expect(screen.getByText('将删除选中的 2 项。删除后无法恢复。')).toBeInTheDocument();
    expect(screen.queryByText('影响范围')).not.toBeInTheDocument();

    await userEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('超过单次上限时提示分批，并锁住提交', () => {
    render(
      <BatchDeleteUsersDialog
        count={BATCH_DELETE_LIMIT + 1}
        loading={false}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(
      screen.getByText(new RegExp(`单次最多删除 ${BATCH_DELETE_LIMIT} 项`)),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('删除确认词')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '批量删除' }),
    ).toBeDisabled();
  });
});
