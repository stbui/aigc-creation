import { useMemo } from 'react';
import { ActionButton, StatusTag, type AdminColumn } from './components';
import { formatDateTime, toCredits } from './utils';
import { BILLING_MODE_LABELS, STATUS_LABELS, STATUS_TONES } from './constants';
import type { BillingOrderView } from './types';

interface UseBillingTableColumnsOptions {
  onOpenDetail: (row: BillingOrderView) => void;
}

/**
 * 账单宽表的列定义；展示逻辑与页面编排分离，避免筛选与写操作状态每次变更
 * 都重建整张列表。
 *
 * 金额列只展示计费服务给出的结果：优先实际金额，未结算时回落到预留金额，
 * 页面不重算任何口径。「已退」按 `route_switch` 标注为换线重预留 ——
 * 钱没离开平台，财务口径不计入已退。
 */
export function useBillingTableColumns({
  onOpenDetail,
}: UseBillingTableColumnsOptions) {
  return useMemo<Array<AdminColumn<BillingOrderView>>>(
    () => [
      {
        key: 'createdAt',
        title: '时间',
        width: 150,
        render: (row) => (
          <span className="text-xs tabular-nums text-muted-foreground">
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        key: 'user',
        title: '用户',
        width: 180,
        cellTitle: (row) => row.userEmail || row.userId,
        render: (row) => <span className="truncate text-xs">{row.userEmail || row.userId || '—'}</span>,
      },
      {
        key: 'model',
        title: '前台模型',
        width: 150,
        render: (row) => <span className="truncate font-mono text-xs">{row.model || '—'}</span>,
      },
      {
        key: 'capability',
        title: '生成类型',
        width: 130,
        render: (row) => <span className="truncate text-xs">{row.capability}{row.scene ? ` · ${row.scene}` : ''}</span>,
      },
      {
        key: 'channel',
        title: '渠道',
        width: 150,
        render: (row) => <span className="truncate text-xs">{row.channelName || '—'}</span>,
      },
      {
        key: 'channelModel',
        title: '渠道模型',
        width: 160,
        render: (row) => <span className="truncate text-xs">{row.channelModelName || '—'}</span>,
      },
      {
        key: 'billing',
        title: '计费方式',
        width: 110,
        render: (row) => <span className="text-xs">{BILLING_MODE_LABELS[row.billingMode] ?? row.billingMode}</span>,
      },
      {
        key: 'quantity',
        title: '数量',
        width: 70,
        align: 'right',
        render: (row) => <span className="text-xs tabular-nums">{row.quantity}</span>,
      },
      {
        key: 'amount',
        title: '金额（积分）',
        width: 130,
        align: 'right',
        render: (row) => (
          <div className="flex flex-col gap-0.5 text-xs tabular-nums">
            <span className="text-foreground">
              {toCredits(row.actualAmountMicrocredits || row.reservedAmountMicrocredits)}
            </span>
            {row.refundedAmountMicrocredits > 0 && (
              <span className="text-warn-text">
                退 {toCredits(row.refundedAmountMicrocredits)}
                {row.refundReason === 'route_switch' ? '（换线重预留）' : ''}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        title: '状态 / 核对批次',
        width: 170,
        render: (row) => (
          <div className="flex min-w-0 flex-col items-start gap-1">
            <StatusTag
              status={row.status}
              tone={STATUS_TONES[row.status] ?? 'muted'}
              label={STATUS_LABELS[row.status] ?? row.status}
            />
            {row.reviewBatchId && (
              <span
                className="max-w-full truncate font-mono text-xs text-muted-foreground"
                title={row.reviewBatchId}
              >
                {row.reviewBatchId}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'ops',
        title: '操作',
        width: 80,
        fixed: 'right',
        render: (row) => (
          <ActionButton variant="ghost" size="sm" onClick={() => onOpenDetail(row)}>
            详情
          </ActionButton>
        ),
      },
    ],
    [onOpenDetail],
  );
}
