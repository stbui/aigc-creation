import { Panel } from './components';
import { AssetGrid } from './AssetGrid';
import { AssetTable } from './AssetTable';
import { AssetViewToolbar } from './AssetViewToolbar';
import { GRID_PAGE_SIZE, TABLE_PAGE_SIZE, type AssetRow } from './constants';
import type { AssetStatus } from './types';

interface ListViewProps {
  items: AssetRow[];
  loading: boolean;
  error: string | null;
  view: 'grid' | 'table';
  page: number;
  pageSize: number;
  total: number;
  selected: string[];
  selectable: boolean;
  statusBusyId: string | null;
  hasFilter: boolean;
  allPageSelected: boolean;
  somePageSelected: boolean;
  busy: boolean;
  canHide: boolean;
  canDelete: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onToggleSelected: (id: string, checked: boolean) => void;
  onSelectedChange: (ids: string[]) => void;
  onToggleSelectPage: (checked: boolean) => void;
  onClearSelection: () => void;
  onBatchHide: () => void;
  onBatchShow: () => void;
  onBatchDelete: () => void;
  onViewChange: (view: 'grid' | 'table') => void;
  onPreview: (id: string) => void;
  onToggleStatus: (row: AssetRow, next: AssetStatus) => void;
  onDelete: (row: AssetRow) => void;
  onPageChange: (page: number, pageSize?: number) => void;
}

/**
 * 素材列表（scheme 视图 `ListView`）：网格 / 表格两态 + 工具条 + 分页。
 *
 * 表格与网格共用同一份取数（`useList`），切换视图只改页码与页大小：网格一页
 * 60 张便利「扫图」，表格一页 20 行便利「查属性」。切换时页码回 1，否则从网格
 * 第 4 页切到表格会落在越界页上显示空表。
 *
 * 表格页大小必须落在 `AdminDataTable` 的选项集里，否则选择器显示空值。
 */
export function ListView({
  items,
  loading,
  error,
  view,
  page,
  pageSize,
  total,
  selected,
  selectable,
  statusBusyId,
  hasFilter,
  allPageSelected,
  somePageSelected,
  busy,
  canHide,
  canDelete,
  onRetry,
  onResetFilters,
  onToggleSelected,
  onSelectedChange,
  onToggleSelectPage,
  onClearSelection,
  onBatchHide,
  onBatchShow,
  onBatchDelete,
  onViewChange,
  onPreview,
  onToggleStatus,
  onDelete,
  onPageChange,
}: ListViewProps) {
  /** 表格页大小必须落在 `AdminDataTable` 的选项集里，否则选择器显示空值 */
  const tablePageSize = [20, 50, 100].includes(pageSize) ? pageSize : TABLE_PAGE_SIZE;

  return (
    <Panel
      title={view === 'grid' ? '缩略图网格' : '素材列表'}
      extra={
        <AssetViewToolbar
          view={view}
          itemCount={items.length}
          selectedCount={selected.length}
          selectable={selectable}
          canHide={canHide}
          canDelete={canDelete}
          busy={busy}
          loading={loading}
          allPageSelected={allPageSelected}
          somePageSelected={somePageSelected}
          onBatchHide={onBatchHide}
          onBatchShow={onBatchShow}
          onBatchDelete={onBatchDelete}
          onClearSelection={onClearSelection}
          onToggleSelectPage={onToggleSelectPage}
          onViewChange={onViewChange}
          onRefresh={onRetry}
        />
      }
    >
      {view === 'grid' ? (
        <AssetGrid
          items={items}
          loading={loading}
          error={error}
          page={page}
          pageSize={pageSize}
          total={total}
          selected={selected}
          selectable={selectable}
          hasFilter={hasFilter}
          onRetry={onRetry}
          onResetFilters={onResetFilters}
          onToggleSelected={onToggleSelected}
          onSelectMany={onSelectedChange}
          onPreview={onPreview}
          onPageChange={(next) => onPageChange(next, GRID_PAGE_SIZE)}
        />
      ) : (
        <AssetTable
          items={items}
          loading={loading}
          error={error}
          page={page}
          pageSize={tablePageSize}
          total={total}
          selected={selected}
          selectable={selectable}
          statusBusyId={statusBusyId}
          canHide={canHide}
          canDelete={canDelete}
          hasFilter={hasFilter}
          onRetry={onRetry}
          onResetFilters={onResetFilters}
          onSelectedChange={onSelectedChange}
          onPreview={onPreview}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
          onPageChange={(next, size) => onPageChange(next, size)}
        />
      )}
    </Panel>
  );
}