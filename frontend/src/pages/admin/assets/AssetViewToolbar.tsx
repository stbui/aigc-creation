import { Grid3x3, List } from 'lucide-react';
import { ActionButton, BatchBar, CheckboxField, RefreshButton, SegmentedGroup } from './components';

interface AssetViewToolbarProps {
  view: 'grid' | 'table';
  itemCount: number;
  selectedCount: number;
  selectable: boolean;
  canHide: boolean;
  canDelete: boolean;
  busy: boolean;
  loading: boolean;
  allPageSelected: boolean;
  somePageSelected: boolean;
  onBatchHide: () => void;
  onBatchShow: () => void;
  onBatchDelete: () => void;
  onClearSelection: () => void;
  onToggleSelectPage: (checked: boolean) => void;
  onViewChange: (view: 'grid' | 'table') => void;
  onRefresh: () => void;
}

/** 素材列表工具条：批量动作、本页全选、刷新与视图切换。 */
export function AssetViewToolbar({
  view,
  itemCount,
  selectedCount,
  selectable,
  canHide,
  canDelete,
  busy,
  loading,
  allPageSelected,
  somePageSelected,
  onBatchHide,
  onBatchShow,
  onBatchDelete,
  onClearSelection,
  onToggleSelectPage,
  onViewChange,
  onRefresh,
}: AssetViewToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      {/* 面板头里的批量段：与 tasks/List.tsx 同法，BatchBar 压平嵌进行内工具条 */}
      {selectedCount > 0 && (
        <BatchBar
          count={selectedCount}
          unit="张"
          className="mb-0 h-8 rounded-md border-0 bg-surface-muted px-2.5 py-0"
        >
          {canHide && (
            <ActionButton variant="secondary" size="sm" onClick={onBatchHide} disabled={busy}>
              批量下架
            </ActionButton>
          )}
          {canHide && (
            <ActionButton variant="secondary" size="sm" onClick={onBatchShow} disabled={busy}>
              批量恢复
            </ActionButton>
          )}
          {canDelete && (
            <ActionButton variant="destructive" size="sm" onClick={onBatchDelete} disabled={busy}>
              批量删除
            </ActionButton>
          )}
          <ActionButton variant="ghost" size="sm" onClick={onClearSelection}>
            清空选择
          </ActionButton>
        </BatchBar>
      )}
      {view === 'grid' && itemCount > 0 && selectable && (
        <CheckboxField
          size="sm"
          checked={allPageSelected}
          indeterminate={somePageSelected}
          label={allPageSelected ? '取消全选' : '全选本页'}
          onChange={onToggleSelectPage}
        />
      )}
      <SegmentedGroup
        ariaLabel="切换视图"
        value={view}
        onChange={(next) => onViewChange(next as 'grid' | 'table')}
        options={[
          {
            value: 'grid',
            label: (
              <span className="inline-flex items-center gap-1" title="缩略图网格">
                <Grid3x3 className="size-3.5" aria-hidden />
                网格
              </span>
            ),
          },
          {
            value: 'table',
            label: (
              <span className="inline-flex items-center gap-1" title="表格视图">
                <List className="size-3.5" aria-hidden />
                表格
              </span>
            ),
          },
        ]}
      />
      <RefreshButton loading={loading} onRefresh={onRefresh} />
    </div>
  );
}
