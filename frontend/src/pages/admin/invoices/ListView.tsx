import { Link } from 'react-router-dom';
import {
  ActionButton,
  AdminDataTable,
  ExportCsvButton,
  Panel,
  RefreshButton,
  StaleError,
  StatusTag,
  type AdminColumn,
} from './components';
import { KIND_LABELS, STATUS_LABELS } from './constants';
import { adminOrderDetailHref, adminUserHref, formatDateTime, yuan } from './utils';
import type { AdminInvoice } from './types';

type InvoiceActionKind = 'issue' | 'reject' | 'redFlush';

interface ListViewProps {
  rows: AdminInvoice[];
  loading: boolean;
  error: string | null;
  hasFilter: boolean;
  writable: boolean;
  canExport: boolean;
  exporting: boolean;
  pagination: {
    current: number;
    pageSize: number;
    total: number;
    onChange: (page: number, pageSize?: number) => void;
  };
  onExport: () => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onAction: (kind: InvoiceActionKind, row: AdminInvoice) => void;
  onPreview: (row: AdminInvoice) => void;
}

/**
 * 开票申请列表（scheme 视图 `ListView`）。
 *
 * 列定义留在这里而不是页面里：列的内容、宽度、空态文案属于列表自身的展示契约。
 * 行内动作入口（开具 / 驳回 / 冲红 / 预览）的可用性由状态与权限决定 ——
 * 已开具只能登记冲红；已驳回需用户重新申请，不能原地复活。
 */
export function ListView({
  rows,
  loading,
  error,
  hasFilter,
  writable,
  canExport,
  exporting,
  pagination,
  onExport,
  onRetry,
  onResetFilters,
  onAction,
  onPreview,
}: ListViewProps) {
  const columns: Array<AdminColumn<AdminInvoice>> = [
    {
      key: 'invoiceNo',
      title: '发票号',
      width: 190,
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <code className="font-mono font-medium text-foreground">{row.invoiceNo}</code>
          <span className="text-muted-foreground">{formatDateTime(row.createdAt)}</span>
        </div>
      ),
    },
    {
      key: 'orderNo',
      title: '订单号',
      width: 190,
      render: (row) => (
        <Link className="text-foreground hover:underline" to={adminOrderDetailHref(row.orderId)}>
          <code className="font-mono">{row.orderNo ?? row.orderId}</code>
        </Link>
      ),
    },
    {
      key: 'user',
      title: '用户',
      width: 190,
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          {row.userName && <span>{row.userName}</span>}
          <span className="text-muted-foreground">
            {row.userEmail ? (
              <Link className="hover:underline" to={adminUserHref(row.userEmail)}>
                {row.userEmail}
              </Link>
            ) : (
              '—'
            )}
          </span>
        </div>
      ),
    },
    {
      key: 'title',
      title: '抬头',
      width: 200,
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span>
            {row.title}
            <span className="text-muted-foreground"> · {KIND_LABELS[row.kind] ?? row.kind}</span>
          </span>
          {row.taxNo && <code className="font-mono text-muted-foreground">{row.taxNo}</code>}
        </div>
      ),
    },
    {
      key: 'amount',
      title: '金额',
      width: 120,
      align: 'right',
      render: (row) => <span className="tabular-nums">¥ {yuan(row.amountCents)}</span>,
    },
    {
      key: 'status',
      title: '状态',
      width: 200,
      render: (row) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <StatusTag status={row.status} label={STATUS_LABELS[row.status]} />
          {row.status === 'rejected' && row.rejectReason && (
            <span className="line-clamp-1 text-muted-foreground" title={row.rejectReason}>
              {row.rejectReason}
            </span>
          )}
          {row.status === 'red_flushed' && (
            <span
              className="line-clamp-1 text-muted-foreground"
              title={row.redFlushReason ?? undefined}
            >
              {row.redFlushReason ?? '未填写冲红原因'}
              {row.redFlushedAt ? ` · ${formatDateTime(row.redFlushedAt)}` : ''}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'ops',
      title: '操作',
      width: 170,
      fixed: 'right',
      render: (row) => (
        <div className="flex items-center gap-1">
          {/* 已开具只能登记冲红；已驳回需用户重新申请，不能原地复活 */}
          {row.status === 'pending' && writable && (
            <>
              <ActionButton variant="ghost" size="sm" onClick={() => onAction('issue', row)}>
                开具
              </ActionButton>
              <ActionButton variant="ghost" size="sm" onClick={() => onAction('reject', row)}>
                驳回
              </ActionButton>
            </>
          )}
          {row.status === 'issued' && writable && (
            <ActionButton variant="ghost" size="sm" onClick={() => onAction('redFlush', row)}>
              冲红登记
            </ActionButton>
          )}
          {(row.status === 'issued' || row.status === 'red_flushed') && (
            <ActionButton variant="ghost" size="sm" onClick={() => onPreview(row)}>
              预览
            </ActionButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <Panel
      title="开票申请"
      note="默认展示全部，按状态与关键字筛选"
      extra={
        <>
          {canExport && <ExportCsvButton exporting={exporting} onExport={onExport} />}
          <RefreshButton loading={loading} onRefresh={onRetry} />
        </>
      }
    >
      {/* 刷新失败但手上还有上一次的数据: 只挂提示, 不把整个列表藏起来 */}
      {error && rows.length > 0 && <StaleError error={error} onRetry={onRetry} />}

      <AdminDataTable<AdminInvoice>
        rows={rows}
        columns={columns}
        rowKey={(row) => row.id}
        loading={loading}
        error={rows.length === 0 ? error : null}
        onRetry={onRetry}
        minWidth={1180}
        emptyText={hasFilter ? '暂无匹配的开票申请' : '暂无开票申请'}
        emptyDescription={
          hasFilter
            ? '没有匹配当前条件的申请，可以清除筛选后重新查看。'
            : '用户提交开票申请后会出现在这里。'
        }
        emptyAction={
          hasFilter ? (
            <ActionButton variant="secondary" size="sm" onClick={onResetFilters}>
              清除筛选
            </ActionButton>
          ) : undefined
        }
        pagination={pagination}
      />
    </Panel>
  );
}
