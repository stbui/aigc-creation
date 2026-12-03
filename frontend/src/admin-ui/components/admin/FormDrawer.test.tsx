import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '../../providers/ConfirmProvider';
import { FormDrawer } from './formDrawer';

/*
 * 抽屉关闭契约：即使有未保存修改，关闭也直接放行，不再弹丢弃确认。
 */
function renderDrawer(props: { dirty?: boolean; busy?: boolean } = {}) {
  const onClose = vi.fn();
  const onSubmit = vi.fn();
  render(
    <ConfirmProvider>
      <FormDrawer
        open
        title="编辑提示词"
        onClose={onClose}
        onSubmit={onSubmit}
        dirty={props.dirty}
        busy={props.busy}
      >
        <p>表单内容</p>
      </FormDrawer>
    </ConfirmProvider>,
  );
  return { onClose, onSubmit };
}

describe('FormDrawer 关闭确认', () => {
  it('无修改时直接关闭，不弹确认', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();

    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('admin-confirm-dialog')).not.toBeInTheDocument();
  });

  it('保存区按钮关联真实 form，按 Enter 也会提交', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDrawer();

    expect(screen.getByTestId('admin-form-drawer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('有修改时直接关闭，不弹确认', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer({ dirty: true });

    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('admin-confirm-dialog')).not.toBeInTheDocument();
  });

  it('有修改时按 Escape 也直接关闭', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer({ dirty: true });

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('admin-confirm-dialog')).not.toBeInTheDocument();
  });

  it('保存中不响应关闭，也不弹确认', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer({ dirty: true, busy: true });

    expect(screen.getByRole('button', { name: '取消' })).toBeDisabled();
    await user.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByTestId('admin-confirm-dialog')).not.toBeInTheDocument();
  });
});
