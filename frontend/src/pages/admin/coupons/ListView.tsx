import { Plus } from 'lucide-react';
import {
  ActionButton,
  AdminDataTable,
  EmptyState,
  ExportCsvButton,
  ListError,
  Panel,
  RefreshButton,
  SkeletonBody,
  type AdminColumn,
} from './components';
import type { AdminCoupon } from './types';

interface ListViewProps {
  columns: Array<AdminColumn<AdminCoupon>>;
  rows: AdminCoupon[];
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  writable: boolean;
  /** 有 `data.export` 才出现导出按钮 */
  canExport: boolean;
  exporting: boolean;
  busy: boolean;
  hasFilter: boolean;
  onExport: () => void;
  onEdit: (row: AdminCoupon) => void;
  onToggle: (row: AdminCoupon) => void;
  onDelete: (row: AdminCoupon) => void;
  onPageChange: (page: number, size?: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onCreate: () => void;
}

/** 券列表：工具栏 + 表格 + 服务端分页 + 三态。 */
export function ListView({
  columns,
  rows,
  loading,
  error,
  total,
  page,
  pageSize,
  writable,
  canExport,
  exporting,
  busy,
  hasFilter,
  onExport,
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
      title="券列表"
      extra={
        <>
          {canExport && <ExportCsvButton exporting={exporting} onExport={onExport} />}
          <RefreshButton loading={loading} onRefresh={onRetry} />
        </>
      }
    >
      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {error && rows.length > 0 && <ListError error={error} onRetry={onRetry} />}

      {loading && rows.length === 0 ? (
        /* 面板外壳已经是实的，只替内容行 —— 再套一层骨架就多了一道假边框 */
        <SkeletonBody rows={3} />
      ) : (
        <AdminDataTable<AdminCoupon>
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={loading}
          error={rows.length === 0 ? error : null}
          onRetry={onRetry}
          /* 整行可点开编辑；只读账号不挂这个入口，避免打开一个存不了的抽屉 */
          onRowClick={writable ? onEdit : undefined}
          /* 只设下限：抬到列宽总和会把状态列挤出 1280 视口的可视区 */
          minWidth={1120}
          pagination={{
            current: page,
            pageSize,
            total,
            unit: '张',
            onChange: onPageChange,
          }}
          emptyText={
            hasFilter
              ? '没有匹配的优惠券。清除筛选条件后再试。'
              : '还没有优惠券。新建第一张券，C 端结算页才会出现可用的抵扣项。'
          }
          emptyAction={
            hasFilter ? (
              <ActionButton variant="secondary" size="sm" onClick={onResetFilters}>
                清除筛选
              </ActionButton>
            ) : writable ? (
              <ActionButton variant="default" size="sm" icon={Plus} onClick={onCreate}>
                创建第一张券
              </ActionButton>
            ) : undefined
          }
        />
      )}
    </Panel>
  );
}
