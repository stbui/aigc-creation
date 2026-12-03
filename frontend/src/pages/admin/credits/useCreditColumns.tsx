import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ActionButton, StatusTag, type AdminColumn } from './components';
import { adminUserDetailHref, fmtTime } from './utils';
import type { AdminCreditRow } from './types';

interface UseCreditColumnsOptions {
  onOpenDetail: (row: AdminCreditRow) => void;
  onAdjust: (row: AdminCreditRow) => void;
  onRequestDelete: (row: AdminCreditRow) => void;
  canDelete: (row: AdminCreditRow) => boolean;
  canAdjust: boolean;
}

/**
 * 账本列表列定义。
 *
 * 身份拆成「用户 / 邮箱 / 状态」三列：把昵称、邮箱、cuid 叠进同一单元格会撑高
 * 行、让六个数字列纵向留白、扫视对不齐。已注销账号的 name / email 没有区分度
 * （后端写死「已注销用户」与 `deleted_<id>@anonymized.local`），用户列改用 ID
 * 前缀做扫视锚点、邮箱列留空、状态列统一说「已注销」。
 *
 * 余额为 0 压成次要色：账本里大量账户余额为 0，让真正有余额的账户跳出来。
 * 完整 ID 不占列，改挂邮箱链接的 title 与明细抽屉。
 */
export function useCreditColumns({
  onOpenDetail,
  onAdjust,
  onRequestDelete,
  canDelete,
  canAdjust,
}: UseCreditColumnsOptions) {
  return useMemo<Array<AdminColumn<AdminCreditRow>>>(
    () => [
      {
        key: 'user',
        title: '用户',
        width: 130,
        render: (row) =>
          row.status === 'deleted' ? (
            <span className="truncate font-mono text-muted-foreground" title={row.userId}>
              账号 {row.userId.slice(0, 8)}
            </span>
          ) : row.name ? (
            <span className="truncate text-foreground" title={row.name}>
              {row.name}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        key: 'email',
        title: '邮箱',
        width: 200,
        render: (row) =>
          row.status === 'deleted' ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <Link
              className="block max-w-[188px] truncate text-foreground hover:underline"
              to={adminUserDetailHref(row.userId)}
              title={`${row.email} · ${row.userId}`}
            >
              {row.email}
            </Link>
          ),
      },
      {
        key: 'status',
        title: '状态',
        width: 84,
        render: (row) => <StatusTag status={row.status} showDot />,
      },
      {
        key: 'balance',
        title: '当前余额',
        width: 100,
        align: 'right',
        render: (row) =>
          row.balance > 0 ? (
            <b className="tabular-nums text-foreground">{row.balance}</b>
          ) : (
            <span className="tabular-nums text-muted-foreground">0</span>
          ),
      },
      {
        key: 'expiringSoon',
        title: '30 天内到期',
        width: 104,
        align: 'right',
        render: (row) =>
          row.expiringSoon > 0 ? (
            <span className="tabular-nums font-medium text-warn-text">{row.expiringSoon}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        key: 'totalEarned',
        title: '累计获得',
        width: 92,
        align: 'right',
        render: (row) => (
          <span className={row.totalEarned > 0 ? 'tabular-nums' : 'tabular-nums text-muted-foreground'}>
            {row.totalEarned}
          </span>
        ),
      },
      {
        key: 'totalConsumed',
        title: '累计消耗',
        width: 92,
        align: 'right',
        render: (row) => (
          <span className={row.totalConsumed > 0 ? 'tabular-nums' : 'tabular-nums text-muted-foreground'}>
            {row.totalConsumed}
          </span>
        ),
      },
      {
        key: 'activeLots',
        title: '有效批次',
        width: 80,
        align: 'right',
        render: (row) => (
          <span className={row.activeLots > 0 ? 'tabular-nums' : 'tabular-nums text-muted-foreground'}>
            {row.activeLots}
          </span>
        ),
      },
      {
        key: 'nearestExpiry',
        title: '最近到期',
        width: 220,
        render: (row) => <span className="text-muted-foreground">{fmtTime(row.nearestExpiry)}</span>,
      },
      {
        key: 'ops',
        title: '操作',
        width: 140,
        fixed: 'right',
        render: (row) => (
          <div className="flex items-center justify-end gap-1">
            <ActionButton variant="ghost" size="sm" onClick={() => onOpenDetail(row)}>
              明细
            </ActionButton>
            <ActionButton
              variant="secondary"
              size="sm"
              disabled={!canAdjust || row.status === 'deleted'}
              onClick={() => onAdjust(row)}
            >
              改积分
            </ActionButton>
            <ActionButton
              variant="destructive"
              size="sm"
              aria-label={`${row.status === 'deleted' ? '清除' : '注销'}账号 ${row.email}`}
              disabled={!canDelete(row)}
              onClick={() => onRequestDelete(row)}
            >
              {row.status === 'deleted' ? '清除' : '删除'}
            </ActionButton>
          </div>
        ),
      },
    ],
    [canAdjust, canDelete, onAdjust, onOpenDetail, onRequestDelete],
  );
}
