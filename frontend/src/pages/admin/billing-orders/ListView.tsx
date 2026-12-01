import {
  ActionButton,
  AdminDataTable,
  BatchBar,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RefreshButton,
  StaleError,
  type AdminColumn,
} from './components';
import type { BillingOrderView } from './types';

interface ListViewProps {
  rows: BillingOrderView[];
  columns: Array<AdminColumn<BillingOrderView>>;
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  selected: string[];
  busy: boolean;
  /** 有核对权限才显示勾选与批量入口；权限边界在后端，这里只决定入口可见性。 */
  selectable: boolean;
  onSelectedChange: (keys: string[]) => void;
  onBatchResolve: () => void;
  onRetry: () => void;
  onPageChange: (page: number, pageSize: number) => void;
}

/**
 * 账单列表面板：工具栏、批量入口、表格与分页。
 *
 * 批量条放在表头右侧而不是列表上方：勾选数与「批量核对」入口同处一区，
 * 滚动长表时不会被表体推走。表格底部的「已选 N 条」随之隐藏，避免同一个
 * 数字上下各说一遍。
 */
export function ListView({
  rows,
  columns,
  loading,
  error,
  total,
  page,
  pageSize,
  selected,
  busy,
  selectable,
  onSelectedChange,
  onBatchResolve,
  onRetry,
  onPageChange,
}: ListViewProps) {
  return (
    <>
      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来。 */}
      {error && rows.length > 0 && <StaleError error={error} onRetry={onRetry} />}

      <Card className="mb-4 gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex-row flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-[13px] font-semibold leading-5">账单列表</CardTitle>
            <CardDescription className="text-xs leading-5">
              「结果不明」既不切线也不退款，需要人工核对后落到结算或退款。
            </CardDescription>
          </div>
          <CardAction className="col-auto row-auto flex flex-wrap items-center justify-end gap-2 self-center justify-self-end">
            <BatchBar
              count={selected.length}
              unit="条"
              className="mb-0 h-8 rounded-md border-0 bg-surface-muted px-2.5 py-0"
            >
              <ActionButton
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={onBatchResolve}
              >
                批量核对
              </ActionButton>
              <ActionButton variant="ghost" size="sm" onClick={() => onSelectedChange([])}>
                清空选择
              </ActionButton>
            </BatchBar>
            {selected.length > 0 && <span className="h-5 w-px bg-border" aria-hidden />}
            <RefreshButton loading={loading} onRefresh={onRetry} />
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <AdminDataTable<BillingOrderView>
            rows={rows}
            columns={columns}
            rowKey={(row) => row.id}
            loading={loading}
            error={rows.length === 0 ? error : null}
            onRetry={onRetry}
            minWidth={1290}
            density="compact"
            selectable={selectable}
            selected={selected}
            onSelectedChange={onSelectedChange}
            rowSelectable={(row) => row.reviewable}
            hideSelectionSummary
            emptyText="没有账单。生成任务成功后才会产生账单记录。"
            pagination={{
              current: page,
              pageSize,
              total,
              unit: '条',
              onChange: onPageChange,
            }}
          />
        </CardContent>
      </Card>
    </>
  );
}
