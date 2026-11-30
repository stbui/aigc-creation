import type { ReactNode } from 'react';
import { AdminDataTable, Panel, type AdminColumn } from './components';
import { toCredits } from './utils';
import type { FinanceDayRow } from './types';

interface ListViewProps {
  rows: FinanceDayRow[];
  loading: boolean;
  rangeNote: string;
  filters: ReactNode;
}

/**
 * 财务分析按日趋势（scheme 视图 `ListView`）：区间筛选条 + 按日汇总表。
 *
 * `null` 成本快照必须显示「—」而不是 0：把未知写成 0 会让毛利看起来凭空变化。
 * 金额单位是积分。
 */
export function ListView({ rows, loading, rangeNote, filters }: ListViewProps) {
  const dayColumns: Array<AdminColumn<FinanceDayRow>> = [
    {
      key: 'date',
      title: '日期',
      width: 120,
      render: (row) => <span className="font-mono text-[12px]">{row.date}</span>,
    },
    { key: 'orders', title: '订单', width: 90, align: 'right', render: (row) => row.orders },
    {
      key: 'settled',
      title: '已结算',
      width: 110,
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.settledOrders}</span>,
    },
    {
      key: 'refunded',
      title: '已退款',
      width: 110,
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.refundedOrders}</span>,
    },
    {
      key: 'charged',
      title: '实收（积分）',
      width: 130,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-foreground">{toCredits(row.chargedMicrocredits)}</span>
      ),
    },
    {
      key: 'refundedAmount',
      title: '已退（积分）',
      width: 130,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-warn-text">{toCredits(row.refundedMicrocredits)}</span>
      ),
    },
    {
      key: 'net',
      title: '净收入（积分）',
      width: 140,
      align: 'right',
      render: (row) => (
        <span className="tabular-nums font-medium">{toCredits(row.netMicrocredits)}</span>
      ),
    },
  ];

  return (
    <Panel title="区间与趋势" note={rangeNote}>
      {filters}
      <AdminDataTable<FinanceDayRow>
        rows={rows}
        columns={dayColumns}
        rowKey={(row) => row.date}
        loading={loading}
        error={null}
        emptyText="该区间没有账单"
        minWidth={880}
      />
    </Panel>
  );
}