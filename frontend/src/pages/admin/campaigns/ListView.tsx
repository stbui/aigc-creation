import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  ActionButton,
  AdminDataTable,
  ExportCsvButton,
  ListError,
  Panel,
  RefreshButton,
  SkeletonBody,
  type AdminColumn,
} from './components';
import type { AdminCampaign } from './types';

interface ListViewProps {
  columns: Array<AdminColumn<AdminCampaign>>;
  rows: AdminCampaign[];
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
  onEdit: (row: AdminCampaign) => void;
  onToggle: (row: AdminCampaign) => void;
  onDelete: (row: AdminCampaign) => void;
  onPageChange: (page: number, pageSize?: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onCreate: () => void;
}

/**
 * 活动列表：工具栏 + 表格 + 服务端分页 + 三态。
 *
 * 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来。整行可点开
 * 编辑；只读账号不挂这个入口，避免打开一个存不了的抽屉。
 */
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
      title="活动列表"
      note="列表状态与筛选均为派生结果：人工状态优先，仅「进行中」按时间窗派生"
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
        <SkeletonBody rows={4} />
      ) : (
        <AdminDataTable<AdminCampaign>
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={loading}
          error={rows.length === 0 ? error : null}
          onRetry={onRetry}
          onRowClick={writable ? onEdit : undefined}
          minWidth={1010}
          pagination={{
            current: page,
            pageSize,
            total,
            unit: '个',
            onChange: onPageChange,
          }}
          emptyText={
            hasFilter
              ? '没有匹配的活动。清除筛选条件后再试。'
              : '还没有活动。新建一个限时活动，C 端会按时间窗自动生效。'
          }
          emptyAction={
            hasFilter ? (
              <ActionButton variant="secondary" size="sm" onClick={onResetFilters}>
                清除筛选
              </ActionButton>
            ) : writable ? (
              <ActionButton variant="default" size="sm" icon={Plus} onClick={onCreate}>
                创建第一个活动
              </ActionButton>
            ) : undefined
          }
        />
      )}
    </Panel>
  );
}
