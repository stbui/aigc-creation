import { useMemo } from 'react';
import {
  ActionButton,
  Button,
  Meter,
  RowMenu,
  StatusTag,
  type AdminColumn,
} from './components';
import { EFFECTIVE_META, SCOPE_LABEL, TYPE_LABEL, type TagTone } from './constants';
import { faceValue, formatDate, yuan } from './utils';
import type { AdminCoupon } from './types';

interface UseCouponColumnsOptions {
  writable: boolean;
  busy: boolean;
  onEdit: (row: AdminCoupon) => void;
  onToggle: (row: AdminCoupon) => void;
  onDelete: (row: AdminCoupon) => void;
}

/**
 * 券列表的列定义；展示逻辑与页面编排分离，避免筛选与写操作状态每次变更
 * 都重建整张列表。
 *
 * 状态列优先展示派生生效态：过期 / 未开始 / 售罄不是人工停用，混在一起会让
 * 运营以为开关被谁动过。面额语义随类型而变（折扣是万分比、其余是分），
 * 展示统一走 `faceValue`，不在此重算单位。
 */
export function useCouponColumns({
  writable,
  busy,
  onEdit,
  onToggle,
  onDelete,
}: UseCouponColumnsOptions) {
  return useMemo<Array<AdminColumn<AdminCoupon>>>(
    () => [
      {
        key: 'code',
        title: '券码',
        /* 券码最长 24 位等宽字符，125px 会贴到名称列 */
        width: 150,
        render: (row) => (
          <Button
            variant="link"
            size="sm"
            className="h-auto justify-start p-0 font-mono text-foreground"
            onClick={() => onEdit(row)}
          >
            {row.code}
          </Button>
        ),
      },
      { key: 'name', title: '名称', width: 150, render: (row) => <span>{row.name}</span> },
      {
        key: 'type',
        title: '类型',
        width: 70,
        render: (row) => <span>{TYPE_LABEL[row.type] ?? row.type}</span>,
      },
      {
        key: 'value',
        title: '面额',
        width: 90,
        render: (row) => (
          <span className="font-medium text-foreground">
            {faceValue({ type: row.type, value: row.value })}
          </span>
        ),
      },
      {
        key: 'threshold',
        title: '门槛',
        width: 90,
        render: (row) =>
          row.thresholdCents > 0 ? (
            <span className="tabular-nums">满 ¥{yuan(row.thresholdCents)}</span>
          ) : (
            <span className="text-muted-foreground">无门槛</span>
          ),
      },
      {
        key: 'scope',
        title: '适用范围',
        width: 110,
        render: (row) => <span>{SCOPE_LABEL[row.scope] ?? row.scope}</span>,
      },
      {
        key: 'used',
        title: '核销',
        width: 100,
        render: (row) => {
          const total = row.totalCount === 0 ? null : row.totalCount;
          const occupied = row.usedCount + row.pendingReserved;
          const pct = total ? Math.round((occupied / total) * 100) : null;
          return (
            <div className="flex flex-col gap-1">
              <span className="tabular-nums">
                {occupied}
                {total ? ` / ${total}` : ' / 不限'}
              </span>
              {row.pendingReserved > 0 && (
                <span className="text-xs text-muted-foreground">
                  含待支付预占 {row.pendingReserved}
                </span>
              )}
              {pct !== null && (
                <Meter value={Math.min(pct, 100)} className="h-1 w-16" decorative />
              )}
            </div>
          );
        },
      },
      {
        key: 'valid',
        title: '有效期',
        width: 180,
        render: (row) => (
          <span className="tabular-nums text-muted-foreground">
            {formatDate(row.validFrom)} ~ {formatDate(row.validTo)}
          </span>
        ),
      },
      {
        key: 'status',
        title: '状态',
        width: 80,
        render: (row) => {
          const meta =
            EFFECTIVE_META[row.effective] ?? { label: row.status, tone: 'muted' as TagTone };
          return <StatusTag status={row.status} label={meta.label} tone={meta.tone} />;
        },
      },
      {
        key: 'ops',
        title: '操作',
        width: 160,
        fixed: 'right',
        render: (row) =>
          writable ? (
            <div className="flex items-center gap-1">
              <ActionButton variant="ghost" size="sm" onClick={() => onEdit(row)}>
                编辑
              </ActionButton>
              <ActionButton
                variant="ghost"
                size="sm"
                /* 停用不必用一整块红底: 一行一个红按钮会把整张表压成告警墙 */
                className={row.status === 'on' ? 'text-danger-text' : undefined}
                disabled={busy}
                onClick={() => onToggle(row)}
              >
                {row.status === 'on' ? '停用' : '启用'}
              </ActionButton>
              <RowMenu
                label={`${row.name} 更多操作`}
                items={[
                  {
                    key: 'delete',
                    label: '删除',
                    danger: true,
                    onSelect: () => onDelete(row),
                  },
                ]}
              />
            </div>
          ) : null,
      },
    ],
    [writable, busy, onEdit, onToggle, onDelete],
  );
}
