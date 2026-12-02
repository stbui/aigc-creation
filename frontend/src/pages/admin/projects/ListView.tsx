import type { ReactNode } from 'react';
import { Panel, AdminDataTable, StaleError, type AdminColumn } from './components';
import type { AdminProject } from './types';

export function ListView({
  rows,
  columns,
  loading,
  error,
  onRetry,
  emptyAction,
  page,
  pageSize,
  total,
  onPageChange,
  selected,
  onSelectedChange,
}: {
  rows: AdminProject[];
  columns: Array<AdminColumn<AdminProject>>;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  emptyAction?: ReactNode;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number, pageSize: number) => void;
  selected: string[];
  onSelectedChange: (keys: string[]) => void;
}) {
  return (
    <>
      {error && rows.length > 0 && <StaleError error={error} onRetry={onRetry} />}
      <Panel title="项目分类" note={`${total} 个项目`}>
        <AdminDataTable
          rows={rows}
          columns={columns}
          rowKey={(project) => project.id}
          selectable
          selected={selected}
          onSelectedChange={onSelectedChange}
          loading={loading}
          error={error}
          onRetry={onRetry}
          emptyText={total > 0 ? '没有匹配的项目' : '还没有项目分类'}
          emptyAction={emptyAction}
          pagination={{
            current: page,
            pageSize,
            total,
            unit: '个项目',
            onChange: onPageChange,
          }}
        />
      </Panel>
    </>
  );
}
