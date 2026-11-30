import { ActionButton, AdminDataTable, BatchBar, type AdminColumn } from './components';
import type { AdminOrderRow } from './types';

interface ListViewProps {
  columns: Array<AdminColumn<AdminOrderRow>>;
  rows: AdminOrderRow[];
  loading: boolean;
  error: string | null;
  selected: string[];
  page: number;
  pageSize: number;
  total: number;
  hasFilter: boolean;
  canMarkPaid: boolean;
  busy: boolean;
  onRetry: () => void;
  onSelectedChange: (keys: string[]) => void;
  onPageChange: (page: number, pageSize: number) => void;
  onOpenDetail: (id: string) => void;
  onBatchMarkPaid: () => void;
  onReset: () => void;
}

/**
 * 订单列表：批量动作条 + 表格 + 服务端分页 + 三态。
 *
 * 批量条贴在表头上方：勾选后要立即看到「能动多少笔」。整页没有「待支付」订单时
 * 勾选框全禁用 —— 一句话说清是哪种情况，避免运营以为页面坏了。整行可点开详情；
 * 翻页清空选择（批量核销 / 退款只应对看得见的行下手）。
 */
export function ListView({
  columns,
  rows,
  loading,
  error,
  selected,
  page,
  pageSize,
  total,
  hasFilter,
  canMarkPaid,
  busy,
  onRetry,
  onSelectedChange,
  onPageChange,
  onOpenDetail,
  onBatchMarkPaid,
  onReset,
}: ListViewProps) {
  return (
    <>
      {/* 批量条贴在表头上方: 勾选后要立即看到「能动多少笔」 */}
      <BatchBar count={selected.length} unit="单">
        {canMarkPaid && (
          <ActionButton
            variant="default"
            size="sm"
            disabled={busy}
            onClick={onBatchMarkPaid}
          >
            批量核销
          </ActionButton>
        )}
        <ActionButton variant="ghost" size="sm" onClick={() => onSelectedChange([])}>
          清空选择
        </ActionButton>
      </BatchBar>

      {/*
       * 整页没有「待支付」订单时，勾选框会全部禁用。勾选框disabled但没有任何
       * 说明，运营只会以为页面坏了或自己没权限 —— 一句话说清是哪种情况。
       */}
      {rows.length > 0 && !rows.some((row) => row.status === 'pending') && (
        <p className="mb-2 text-xs text-muted-foreground">
          当前列表没有「待支付」订单，勾选与批量核销不可用（批量核销只处理待支付订单）。
        </p>
      )}

      <AdminDataTable<AdminOrderRow>
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        onRowClick={(row) => onOpenDetail(row.id)}
        minWidth={1090}
        fixedLayout
        selectable
        selected={selected}
        onSelectedChange={onSelectedChange}
        // 只有待支付能核销; 已支付/已退款选中后再点批量核销只会得到一堆失败项
        rowSelectable={(row) => row.status === 'pending'}
        pagination={{
          current: page,
          pageSize,
          total,
          unit: '单',
          onChange: (page, size) => {
            onSelectedChange([]);
            onPageChange(page, size);
          },
        }}
        emptyText={
          hasFilter
            ? '没有符合条件的订单。清除筛选或换一个时间范围试试。'
            : '还没有订单。用户下单后会出现在这里。'
        }
        emptyAction={
          hasFilter ? (
            <ActionButton variant="secondary" size="sm" onClick={onReset}>
              清除筛选
            </ActionButton>
          ) : undefined
        }
      />
    </>
  );
}
