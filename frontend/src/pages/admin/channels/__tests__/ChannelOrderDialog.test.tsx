import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '~/admin-ui/providers/ToastProvider';

import { ChannelOrderDialog } from '../ChannelOrderDialog';

const channelApi = vi.hoisted(() => ({
  adminChannelsApi: {
    order: vi.fn(),
    modelOrder: vi.fn(),
    saveOrder: vi.fn(),
    saveModelOrder: vi.fn(),
  },
}));

vi.mock('../api', () => channelApi);

/**
 * 排序弹窗的列表改由 dnd-kit 承载后，仍要保证「上下移按钮」与拖拽操作同一份
 * 本地顺序。落位是否跟手属浏览器行为，这里只锁按钮路径与行结构。
 */
function renderDialog() {
  channelApi.adminChannelsApi.order.mockResolvedValue({
    items: [
      { id: 'a', name: '供应商 A', enabled: true },
      { id: 'b', name: '供应商 B', enabled: false },
    ],
  });
  return render(
    <ToastProvider>
      <ChannelOrderDialog open onClose={vi.fn()} onSaved={vi.fn()} />
    </ToastProvider>,
  );
}

describe('ChannelOrderDialog 排序列表', () => {
  it('按接口顺序渲染，序号与停用标记由行组件输出', async () => {
    renderDialog();

    const rows = await screen.findAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['1供应商 A', '2供应商 B已停用']);
  });

  it('下移按钮与拖拽共用同一份本地顺序', async () => {
    renderDialog();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: '下移 供应商 A' }));

    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      '1供应商 B已停用',
      '2供应商 A',
    ]);
  });
});
