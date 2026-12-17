import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import { SOURCE_TOOL_MAP } from '../constants';
import { SchemaToolWorkspace } from '../SchemaToolWorkspace';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

function openLookbook() {
  render(
    <AuthProvider>
      <SchemaToolWorkspace config={SOURCE_TOOL_MAP.get('lookbook')!} tool={SCHEMA_TOOL_MAP.lookbook} />
    </AuthProvider>,
  );
}

it('只替换配置区，右侧沿用本站功能示例和创作结果页签', () => {
  openLookbook();
  const tabs = within(screen.getByRole('tablist', { name: '右侧面板' }));
  expect(tabs.getByRole('tab', { name: '功能示例' })).toHaveAttribute('aria-selected', 'true');
  expect(tabs.getByRole('tab', { name: '创作结果' })).toBeInTheDocument();
  expect(screen.queryByText('教程视频')).not.toBeInTheDocument();
});

it('整组添加、补齐及取消服饰示例，场景仅选一张，多件服饰不倍增费用', () => {
  openLookbook();
  const generate = screen.getByRole('button', { name: /开始生成 1 张.*3 点数/ });
  const write = screen.getByRole('button', { name: 'AI 帮写' });
  const clothes = screen.getByRole('button', { name: 'ws-top-1' });
  const scene = screen.getByRole('button', { name: 's1' });
  expect(write).toBeDisabled();
  fireEvent.click(clothes);
  expect(screen.getByText('3/10')).toBeInTheDocument();
  expect(write).toBeEnabled();
  expect(generate).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: '移除 ws-dress-1' }));
  expect(clothes).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(clothes);
  expect(screen.getByText('3/10')).toBeInTheDocument();
  fireEvent.click(scene);
  expect(screen.getByRole('button', { name: 's2' })).toBeDisabled();
  expect(generate).toBeEnabled();
  fireEvent.click(clothes);
  expect(generate).toBeDisabled();
  expect(write).toBeDisabled();
  fireEvent.click(scene);
  expect(screen.getByRole('button', { name: 's2' })).toBeEnabled();
});

it('放大编辑同步原文，新建任务清空文案但保留取向和比例', async () => {
  openLookbook();
  fireEvent.click(screen.getByText('真实试穿'));
  expect(screen.getByText(/保留松量/)).toBeInTheDocument();
  fireEvent.click(screen.getByText('INS'));
  fireEvent.click(screen.getByRole('button', { name: '3:4' }));
  fireEvent.click(screen.getAllByTitle('放大编辑')[0]);
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.change(dialog.getByRole('textbox'), { target: { value: '针织背心' } });
  fireEvent.click(dialog.getByText('完成'));
  expect(screen.getByText('4/2000')).toBeInTheDocument();
  fireEvent.click(screen.getByText('+ 新建任务'));
  expect(screen.getByLabelText('商品卖点&要求')).toHaveValue('');
  expect(screen.getByText('小红书')).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByText('真实试穿')).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('button', { name: '3:4' })).toHaveAttribute('aria-pressed', 'true');
});

it('保存更多设置时仅为未改过的地区和平台提供语种建议', async () => {
  openLookbook();
  const entry = screen.getByRole('button', { name: /默认中国人/ });
  fireEvent.click(entry);
  const drawer = within(await screen.findByRole('dialog'));
  fireEvent.click(drawer.getByText('英国'));
  fireEvent.click(drawer.getByText('英语'));
  fireEvent.click(drawer.getByText('确定'));
  expect(entry).toHaveTextContent('英国 · 英语 · 亚马逊');
});
