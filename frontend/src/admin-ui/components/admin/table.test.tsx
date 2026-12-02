import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AdminDataTable, type AdminColumn } from './table';

interface Row {
  id: string;
  name: string;
  price: number;
}

const rows: Row[] = [
  { id: 'a', name: '甲', price: 1 },
  { id: 'b', name: '乙', price: 2 },
];

const columns: Array<AdminColumn<Row>> = [
  { key: 'name', title: '名称' },
  { key: 'price', title: '价格', align: 'right' },
];

describe('AdminDataTable 的列显隐', () => {
  it('默认渲染全部列，表头与表体列数一致', () => {
    render(<AdminDataTable rows={rows} columns={columns} rowKey={(row) => row.id} />);
    const headerCells = screen.getAllByRole('columnheader');
    expect(headerCells).toHaveLength(2);
    const bodyRows = screen.getAllByTestId('admin-table-row');
    for (const bodyRow of bodyRows) {
      expect(bodyRow.querySelectorAll('td')).toHaveLength(2);
    }
  });

  it('隐藏列后表头与表体同时少一列', () => {
    render(
      <AdminDataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        hiddenColumns={['price']}
      />,
    );
    const headerCells = screen.getAllByRole('columnheader');
    expect(headerCells).toHaveLength(1);
    expect(headerCells[0]).toHaveTextContent('名称');
    expect(screen.queryByText('价格')).toBeNull();
    const bodyRows = screen.getAllByTestId('admin-table-row');
    for (const bodyRow of bodyRows) {
      expect(bodyRow.querySelectorAll('td')).toHaveLength(1);
    }
  });

  it('已有数据刷新失败时保留数据并显示可重试提示', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <AdminDataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        error="网络失败"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('刷新失败，下面是上一次成功获取的数据')).toBeInTheDocument();
    expect(screen.getByText('甲')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '重试' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('可点击行支持 Enter 和 Space 键打开详情', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(
      <AdminDataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={onRowClick}
      />,
    );

    const row = screen.getAllByTestId('admin-table-row')[0];
    row.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });

  it('多个右固定列按列宽计算不同的 sticky offset', () => {
    render(
      <AdminDataTable
        rows={rows}
        columns={[
          { key: 'name', title: '名称' },
          { key: 'price', title: '价格', width: 80, fixed: 'right' },
          { key: 'id', title: 'ID', width: 120, fixed: 'right' },
        ]}
        rowKey={(row) => row.id}
      />,
    );

    const headers = screen.getAllByRole('columnheader');
    expect(headers[1]).toHaveStyle({ right: '120px' });
    expect(headers[2]).toHaveStyle({ right: '0px' });
  });
});
