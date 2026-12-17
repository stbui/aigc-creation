import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppLayout } from '../AppLayout';
import type { CapabilityDef } from '../../types/api';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: null }) }));
vi.mock('../../context/CreditsContext', () => ({ useCredits: () => ({ balance: null }) }));
vi.mock('../../context/UploadLimitsContext', () => ({ useUploadLimits: () => ({ brand: { name: '货觉AI' } }) }));
vi.mock('../NotificationBell', () => ({ NotificationBell: () => null }));
vi.mock('../UserAccountMenu', () => ({ UserAccountMenu: () => null }));

const product: CapabilityDef = {
  id: 'main_image', name: '商品主图', group: 'ecommerce_gen', summary: '', mode: 'real',
  inputs: 1, inWorkbench: true, params: [], defaultParams: {}, creditCost: 1,
};

function CurrentPath() {
  return <output>{useLocation().pathname}</output>;
}

function renderLayout(path = '/workbench') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppLayout
        groups={[{ id: 'ecommerce_gen', name: '电商设计', desc: '' }]}
        items={[product, { ...product, id: 'detail_image', mode: 'planned' }]}
      >
        <CurrentPath />
      </AppLayout>
    </MemoryRouter>,
  );
}

const sidebar = () => within(screen.getByTestId('app-sidebar'));

describe('工作区顶部分类', () => {
  it('六个分类按指定顺序显示，点击切换侧栏但不离开当前工作区', () => {
    renderLayout();
    const nav = within(screen.getByRole('navigation', { name: '创作分类' }));
    expect(nav.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '商品图', '模特图', '图片 PRO', '图片工具', '平面设计', '视频生成',
    ]);
    expect(sidebar().getByText('商品主图')).toBeInTheDocument();
    expect(sidebar().queryByText('商品详情')).not.toBeInTheDocument();
    fireEvent.click(nav.getByRole('button', { name: '平面设计' }));
    expect(sidebar().queryByText('商品主图')).not.toBeInTheDocument();
    expect(sidebar().getByRole('link', { name: '设计工作台' })).toHaveAttribute('href', '/design');
    expect(screen.getByText('/workbench')).toBeInTheDocument();
  });

  it('悬浮只预览，移入面板可直接选工具，路由与侧栏随之更新', async () => {
    renderLayout('/source-tools/ai-edit');
    const trigger = screen.getByRole('button', { name: '模特图' });
    fireEvent.mouseEnter(trigger);
    const panel = await screen.findByRole('dialog', { name: '模特图' });
    fireEvent.mouseLeave(trigger);
    fireEvent.mouseEnter(panel);
    expect(sidebar().getByRole('link', { name: 'AI 万能改图' })).toHaveAttribute('aria-current', 'page');
    expect(sidebar().queryByText('真人图试衣')).not.toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('link', { name: '真人图试衣' }));
    await screen.findByText('/source-tools/real-tryon');
    expect(trigger).toHaveAttribute('aria-pressed', 'true');
    expect(sidebar().getByRole('link', { name: '真人图试衣' })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('移出后收起，点击已预览的分类可固定对应的侧栏', async () => {
    renderLayout();
    const trigger = screen.getByRole('button', { name: '图片 PRO' });
    fireEvent.mouseEnter(trigger);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.mouseLeave(trigger);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.mouseEnter(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sidebar().getByRole('link', { name: '图案裁剪' })).toHaveAttribute('href', '/source-tools/print-crop');
  });
});
