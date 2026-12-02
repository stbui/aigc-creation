import { Link } from 'react-router-dom';
import { ActionButton, AdminDataTable, Button, StatusTag, type AdminColumn } from './components';
import { formatDateTime } from './utils';
import {
  PRIORITY_LABELS,
  PRIORITY_TONE,
  STATUS_LABELS,
  STATUS_TONE,
  TYPE_LABELS,
} from './constants';
import { adminUserDetailHref } from './utils';
import type { AdminTicketRow } from './types';

/**
 * 工单列表。
 *
 * 行内只保留「处理」一个入口 —— 状态流转与回复都在详情抽屉里完成，避免在
 * 列表上误点流转动到不该动的工单。
 *
 * scheme 视图 `ListView`：只负责表格展示，取数在 `useList`。
 */
export function ListView({
  rows,
  loading,
  error,
  hasFilter,
  current,
  pageSize,
  total,
  onRetry,
  onResetFilters,
  onOpen,
  canClaim = false,
  onClaim,
  onPageChange,
}: {
  rows: AdminTicketRow[];
  loading: boolean;
  error: string | null;
  hasFilter: boolean;
  current: number;
  pageSize: number;
  total: number;
  onRetry: () => void;
  onResetFilters: () => void;
  onOpen: (id: string) => void;
  canClaim?: boolean;
  onClaim?: (id: string) => void;
  onPageChange: (page: number, pageSize?: number) => void;
}) {
  const columns: Array<AdminColumn<AdminTicketRow>> = [
    {
      key: 'ticketNo',
      title: '工单号',
      width: 140,
      render: (row) => (
        <code className="font-mono text-[12px] text-muted-foreground">{row.ticketNo}</code>
      ),
    },
    {
      key: 'subject',
      title: '标题',
      width: 260,
      render: (row) => (
        <Button
          variant="link"
          size="sm"
          className="h-auto max-w-[240px] justify-start overflow-hidden p-0 text-foreground"
          title={row.subject}
          onClick={() => onOpen(row.id)}
        >
          {row.subject}
        </Button>
      ),
    },
    {
      key: 'type',
      title: '类型',
      width: 90,
      render: (row) => (
        <span className="text-[12px] text-muted-foreground">
          {row.typeLabel || TYPE_LABELS[row.type]}
        </span>
      ),
    },
    {
      key: 'userName',
      title: '提交人',
      width: 120,
      render: (row) => <span className="block truncate">{row.userName || '—'}</span>,
    },
    {
      key: 'userEmail',
      title: '邮箱',
      width: 200,
      render: (row) => (
        <Link
          className="block max-w-[190px] truncate text-[12px] text-foreground hover:underline"
          title={row.userEmail}
          to={adminUserDetailHref(row.userId)}
        >
          {row.userEmail}
        </Link>
      ),
    },
    {
      key: 'priority',
      title: '优先级',
      width: 80,
      render: (row) => (
        <StatusTag
          status={row.priority}
          label={PRIORITY_LABELS[row.priority]}
          tone={PRIORITY_TONE[row.priority]}
        />
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 100,
      render: (row) => (
        <StatusTag
          status={row.status}
          label={STATUS_LABELS[row.status]}
          tone={STATUS_TONE[row.status]}
        />
      ),
    },
    {
      key: 'replyCount',
      title: '回复',
      width: 70,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-muted-foreground">{row.replyCount} 条</span>
      ),
    },
    {
      key: 'createdAt',
      title: '提交时间',
      width: 160,
      render: (row) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      title: '更新时间',
      width: 160,
      render: (row) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">
          {formatDateTime(row.updatedAt)}
        </span>
      ),
    },
    {
      key: 'ops',
      title: '',
      width: 150,
      fixed: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {canClaim && !row.assigneeId && onClaim && (
            <ActionButton variant="secondary" size="sm" onClick={() => onClaim(row.id)}>
              认领
            </ActionButton>
          )}
          <ActionButton variant="ghost" size="sm" onClick={() => onOpen(row.id)}>
            处理
          </ActionButton>
        </div>
      ),
    },
  ];

  return (
    <AdminDataTable<AdminTicketRow>
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      minWidth={1530}
      emptyText={hasFilter ? '暂无匹配的工单' : '暂无工单'}
      emptyDescription={
        hasFilter
          ? '没有匹配当前条件的工单，可以清除筛选后重新查看。'
          : '用户提交问题后，工单会出现在这里。'
      }
      emptyAction={
        hasFilter ? (
          <ActionButton variant="secondary" onClick={onResetFilters}>
            清除筛选
          </ActionButton>
        ) : undefined
      }
      pagination={{
        current,
        pageSize,
        total,
        unit: '张工单',
        onChange: onPageChange,
      }}
    />
  );
}
