import {
  ActionButton,
  RefreshButton,
  AdminDataTable,
  BatchBar,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  StaleError,
  type AdminColumn,
} from './components';
import type { AdminTaskListResult, AdminTaskRow, TaskActionKind } from './types';

interface ListProps {
  data: AdminTaskListResult | null;
  columns: Array<AdminColumn<AdminTaskRow>>;
  loading: boolean;
  error: string | null;
  hasFilter: boolean;
  sort: string;
  selected: string[];
  busy: boolean;
  canRetry: boolean;
  canCancel: boolean;
  canDelete: boolean;
  onSelectedChange: (keys: string[]) => void;
  onBatchAction: (kind: TaskActionKind) => void;
  onSortChange: (sort: string | null) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onOpenDetail: (id: string) => void;
  onPageChange: (page: number, pageSize: number) => void;
}

/** 任务列表面板：工具栏、批量入口、紧凑表格和分页。 */
export function ListView({
  data,
  columns,
  loading,
  error,
  hasFilter,
  sort,
  selected,
  busy,
  canRetry,
  canCancel,
  canDelete,
  onSelectedChange,
  onBatchAction,
  onSortChange,
  onRetry,
  onResetFilters,
  onOpenDetail,
  onPageChange,
}: ListProps) {
  const result = data?.result;

  return (
    <>
      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来。 */}
      {error && data && <StaleError error={error} onRetry={onRetry} />}

      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex-row flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-4 py-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-[13px] font-semibold leading-5">任务列表</CardTitle>
          </div>
          <CardAction className="col-auto row-auto flex flex-wrap items-center justify-end gap-2 self-center justify-self-end">
            {selected.length > 0 && (
              <BatchBar
                count={selected.length}
                unit="项"
                className="m-0 h-8 rounded-md border-border bg-surface-muted px-2 py-0"
              >
                {canRetry && (
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => onBatchAction('retry')}
                  >
                    批量重试
                  </ActionButton>
                )}
                {canCancel && (
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    disabled={busy}
                    onClick={() => onBatchAction('cancel')}
                  >
                    批量终止
                  </ActionButton>
                )}
                {canDelete && (
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    disabled={busy}
                    onClick={() => onBatchAction('delete')}
                  >
                    批量删除
                  </ActionButton>
                )}
                <ActionButton variant="ghost" size="sm" onClick={() => onSelectedChange([])}>
                  清空选择
                </ActionButton>
              </BatchBar>
            )}
            <RefreshButton loading={loading} onRefresh={onRetry} />
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <AdminDataTable<AdminTaskRow>
            rows={result?.items ?? []}
            columns={columns}
            rowKey={(row) => row.id}
            loading={loading}
            error={error}
            onRetry={onRetry}
            sort={sort}
            onSortChange={onSortChange}
            /* 单字段单行展示：固定列宽，避免内容把行高重新撑成两行。 */
            minWidth={1080}
            fixedLayout
            density="compact"
            selectable
            hideSelectionSummary
            selected={selected}
            onSelectedChange={onSelectedChange}
            /*
             * 整行可点开详情。此前只有最右侧那个「详情」文字链是入口，
             * 而它恰好是被横向裁掉的那一列。
             */
            onRowClick={(row) => onOpenDetail(row.id)}
            emptyText={hasFilter ? '暂无匹配任务' : '暂无任务'}
            emptyDescription={
              hasFilter
                ? '没有匹配当前条件的任务，可以清除筛选后重新查看。'
                : '前台创建生成任务后，任务会出现在这里。'
            }
            emptyAction={
              hasFilter ? (
                <ActionButton variant="secondary" size="sm" onClick={onResetFilters}>
                  清除筛选
                </ActionButton>
              ) : undefined
            }
            pagination={
              result
                ? {
                    current: result.page,
                    pageSize: result.pageSize,
                    total: result.total,
                    unit: '条',
                    onChange: onPageChange,
                  }
                : undefined
            }
          />
        </CardContent>
      </Card>
    </>
  );
}
