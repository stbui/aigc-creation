import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';
import { ImageContextMenu } from '../ImageContextMenu';

it('图片菜单支持键盘选择并关闭', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(
    <ImageContextMenu
      x={10}
      y={20}
      items={[{ key: 'copy', label: '复制', onSelect }]}
      onClose={onClose}
    />,
  );
  await screen.findByRole('menu', { name: '图片操作' });
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});
