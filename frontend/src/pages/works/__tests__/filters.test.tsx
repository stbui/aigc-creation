import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WorksToolbar } from '../Toolbar';
import { useWorksFilters } from '../useFilters';
import type { Task } from '../../../types/api';

/**
 * 工具栏筛选浮层的鼠标点击回归（Item 87）。
 *
 * 真实浏览器里一次点击会先派发 `pointerdown` 再派发 `click`；`useWorksFilters`
 * 在 document 上监听 `pointerdown` 关闭浮层。判据若与工具栏真实挂载点不一致，
 * 工具栏内的每次按下都会被当成「点空白」，浮层先被卸载，随后的 click 落空。
 * 这里按同样的顺序派发两个事件，断言筛选真的生效、浮层还在。
 */

const DAY_MS = 86400000;

function makeTask(id: string, createdAt: string): Task {
  return {
    id,
    projectId: 'project-1',
    capability: 'free_create',
    status: 'succeeded',
    createdAt,
    outputAsset: {
      id: `asset-${id}`,
      signedUrl: `/uploads/${id}.png`,
      sourceUrl: `/uploads/${id}.png`,
      format: 'image/png',
      modality: 'image',
    },
  } as Task;
}

const todayTask = makeTask('task-today', new Date().toISOString());
const oldTask = makeTask('task-old', new Date(Date.now() - 30 * DAY_MS).toISOString());

function Harness({ tasks }: { tasks: Task[] }) {
  const filters = useWorksFilters({ tasks, caps: null, tab: 'image' });
  return (
    <>
      <WorksToolbar
        filters={filters}
        selectedCount={0}
        downloadableCount={0}
        onDownloadSelected={() => undefined}
      />
      <span data-testid="matching-count">{filters.matchingTasks.length}</span>
      <button type="button" data-testid="outside">
        工具栏外
      </button>
    </>
  );
}

/** 在元素上按真实点击顺序派发 pointerdown → click */
function mouseClick(element: Element) {
  fireEvent.pointerDown(element);
  fireEvent.click(element);
}

function openDateFilter() {
  const triggers = screen.getAllByTestId('works-filter-trigger');
  // 四个触发按钮顺序固定：业务类型 / 日期 / 状态 / 创作任务
  mouseClick(triggers[1]);
  return screen.getByTestId('works-date-popover');
}

describe('我的作品工具栏筛选的鼠标点击', () => {
  it('在浮层内按下并点击「今天」后筛选生效，浮层不被卸载', () => {
    render(<Harness tasks={[todayTask, oldTask]} />);
    expect(screen.getByTestId('matching-count')).toHaveTextContent('2');

    const popover = openDateFilter();
    const todayChip = within(popover).getByRole('button', { name: '今天' });

    mouseClick(todayChip);

    // 浮层仍在，且日期筛选已应用为「今天」：只剩当天的任务
    expect(screen.getByTestId('works-date-popover')).toBeInTheDocument();
    expect(screen.getByTestId('matching-count')).toHaveTextContent('1');
  });

  it('在工具栏内、浮层外按下不关闭已打开的浮层', () => {
    render(<Harness tasks={[todayTask, oldTask]} />);
    openDateFilter();

    fireEvent.pointerDown(screen.getByTestId('works-download'));

    expect(screen.getByTestId('works-date-popover')).toBeInTheDocument();
  });

  it('点工具栏外部关闭浮层（对照）', () => {
    render(<Harness tasks={[todayTask, oldTask]} />);
    openDateFilter();

    mouseClick(screen.getByTestId('outside'));

    expect(screen.queryByTestId('works-date-popover')).not.toBeInTheDocument();
  });
});
