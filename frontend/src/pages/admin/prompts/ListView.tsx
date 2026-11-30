import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  ActionButton,
  AdminDataTable,
  ListError,
  Panel,
  RefreshButton,
  SkeletonBody,
  type AdminColumn,
} from './components';
import type { AdminPrompt } from './types';

interface ListViewProps {
  columns: Array<AdminColumn<AdminPrompt>>;
  rows: AdminPrompt[];
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  sort: string | null;
  onSortChange: (sort: string | null) => void;
  writable: boolean;
  busy: boolean;
  hasFilter: boolean;
  onEdit: (row: AdminPrompt) => void;
  onToggle: (row: AdminPrompt) => void;
  onDelete: (row: AdminPrompt) => void;
  onPageChange: (page: number, pageSize?: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onCreate: () => void;
}

/**
 * 提示词列表：工具栏 + 表格 + 服务端分页 + 三态。
 *
 * 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来。排序在表格
 * 列头直接切换，与筛选同口径。整行可点开编辑；只读账号不挂这个入口。
 */
export function ListView({
  columns,
  rows,
  loading,
  error,
  total,
  page,
  pageSize,
  sort,
  onSortChange,
  writable,
  busy,
  hasFilter,
  onEdit,
  onToggle,
  onDelete,
  onPageChange,
  onRetry,
  onResetFilters,
  onCreate,
}: ListViewProps) {
  return (
    <Panel
      title="提示词列表"
      note="正文摘要用于快速辨认；完整内容在编辑抽屉中查看"
      extra={<RefreshButton loading={loading} onRefresh={onRetry} />}
    >
      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {error && rows.length > 0 && <ListError error={error} onRetry={onRetry} />}

      {loading && rows.length === 0 ? (
        /* 面板外壳已经是实的，只替内容行 —— 再套一层骨架就多了一道假边框 */
        <SkeletonBody rows={4} />
      ) : (
        <AdminDataTable<AdminPrompt>
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={loading}
          error={rows.length === 0 ? error : null}
          onRetry={onRetry}
          onRowClick={writable ? onEdit : undefined}
          minWidth={writable ? 1090 : 920}
          sort={sort}
          onSortChange={onSortChange}
          pagination={{
            current: page,
            pageSize,
            total,
            unit: '条',
            onChange: onPageChange,
          }}
          emptyText={
            hasFilter
              ? '没有匹配的提示词。清除筛选条件后再试。'
              : '还没有提示词。新建第一条提示词，后续可在生成侧复用。'
          }
          emptyAction={
            hasFilter ? (
              <ActionButton variant="secondary" size="sm" onClick={onResetFilters}>
                清除筛选
              </ActionButton>
            ) : writable ? (
              <ActionButton variant="default" size="sm" icon={Plus} onClick={onCreate}>
                创建第一条提示词
              </ActionButton>
            ) : undefined
          }
        />
      )}
    </Panel>
  );
}
