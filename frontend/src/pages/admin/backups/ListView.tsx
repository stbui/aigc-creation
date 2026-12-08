import { ActionButton, EmptyState, Panel } from './components';
import { BACKUP_FILTER_LABELS } from './constants';
import { BackupTable } from './BackupTable';
import { FiltersView } from './FiltersView';
import type { AdminBackup } from './types';

interface ListViewProps {
  filteredRows: AdminBackup[];
  filter: string | undefined;
  onFilterChange: (value: string | undefined) => void;
  onClearFilter: () => void;
  loading: boolean;
  error: string | null;
  canRun: boolean;
  busy: boolean;
  expanded: string[];
  onExpandedChange: (ids: string[]) => void;
  onVerify: (row: AdminBackup) => void;
  onDownload: (row: AdminBackup) => void;
  onDelete: (row: AdminBackup) => void;
  onRetry: () => void;
  onRunBackup: () => void;
}

/**
 * 备份记录列表（scheme 视图 `ListView`）：筛选条 + 三态 + 备份表。
 *
 * 未验证的备份视为无效、不可下载 —— 这条口径由 `BackupTable` 按行落实，列表层
 * 只负责三态与筛选。取数在 `useList`，写操作在 `useBackupActions`。
 */
export function ListView({
  filteredRows,
  filter,
  onFilterChange,
  onClearFilter,
  loading,
  error,
  canRun,
  busy,
  expanded,
  onExpandedChange,
  onVerify,
  onDownload,
  onDelete,
  onRetry,
  onRunBackup,
}: ListViewProps) {
  return (
    <Panel title="备份记录" note="未验证的备份视为无效，不可下载">
      <FiltersView filter={filter} onFilterChange={onFilterChange} onClear={onClearFilter} />
      {filteredRows.length === 0 ? (
        <EmptyState
          title={
            filter ? `没有${BACKUP_FILTER_LABELS[filter] ?? ''}的备份记录` : '还没有任何备份记录'
          }
          description={
            filter
              ? '清除筛选可查看全部备份记录。'
              : '备份是数据恢复的前提；先执行一次手动备份，再开启定时备份。'
          }
          action={
            filter ? (
              <ActionButton variant="secondary" size="sm" onClick={onClearFilter}>
                清除筛选
              </ActionButton>
            ) : canRun ? (
              <ActionButton variant="default" size="sm" onClick={onRunBackup} disabled={busy}>
                立即执行一次备份
              </ActionButton>
            ) : undefined
          }
        />
      ) : (
        <BackupTable
          rows={filteredRows}
          loading={loading}
          error={error}
          onRetry={onRetry}
          expanded={expanded}
          onExpandedChange={onExpandedChange}
          canRun={canRun}
          busy={busy}
          onVerify={onVerify}
          onDownload={onDownload}
          onDelete={onDelete}
        />
      )}
    </Panel>
  );
}
