import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { SortableList, SortableRow } from './SortableList';

/**
 * 只锁组件契约：列表结构、序号由组件统一输出、把手可聚焦且在禁用态退出。
 *
 * 落位路径不在这里断言：jsdom 没有真实几何，dnd-kit 的 droppable 测量与键盘
 * 坐标换算拿不到距离，拖动会静默落在原位。指针与键盘落位需在浏览器里手测。
 */
function Harness({ initial, disabled = false }: { initial: string[]; disabled?: boolean }) {
  const [ids] = useState(initial);
  return (
    <SortableList ids={ids} ariaLabel="测试列表" onMove={() => {}}>
      {ids.map((id, index) => (
        <SortableRow key={id} id={id} index={index} handleLabel={`拖动 ${id}`} disabled={disabled}>
          <span>{id}</span>
        </SortableRow>
      ))}
    </SortableList>
  );
}

describe('SortableList', () => {
  it('渲染为带无障碍名称的列表，序号由组件统一输出', () => {
    render(<Harness initial={['a', 'b', 'c']} />);

    expect(screen.getByRole('list', { name: '测试列表' })).toBeInTheDocument();
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(rows[1].textContent).toBe('2b');
  });

  it('把手是可聚焦按钮，并标记为可排序', () => {
    render(<Harness initial={['a', 'b']} />);

    const handle = screen.getByRole('button', { name: '拖动 b' });
    expect(handle).toHaveAttribute('aria-roledescription', 'sortable');
    expect(handle.tabIndex).toBe(0);
  });

  it('禁用时把手不可聚焦、不可拖动', () => {
    render(<Harness initial={['a', 'b']} disabled />);

    const handle = screen.getByRole('button', { name: '拖动 a' });
    expect(handle).toBeDisabled();
    expect(handle).toHaveAttribute('aria-disabled', 'true');
  });
});
