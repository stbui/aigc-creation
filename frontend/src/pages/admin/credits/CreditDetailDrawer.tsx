import { Link } from 'react-router-dom';
import {
  AdminDataTable,
  Descriptions,
  DetailSection,
  Drawer,
  EmptyState,
  ListError,
  SkeletonBody,
  StatCards,
  StatusTag,
  StaleError,
  type AdminColumn,
} from './components';
import { LEDGER_LABELS, SOURCE_LABELS } from './constants';
import { useCreditDetail, useDiscardConfirm } from './hooks';
import {
  adminBillingOrderDetailHref,
  adminCreditHref,
  adminOrderDetailHref,
  adminOrderHref,
  adminTaskHref,
  adminTasksHref,
  adminUserDetailHref,
  cn,
  fmtTime,
  signed,
} from './utils';
import type { AdminCreditLedgerRow, AdminCreditLotRow, AdminCreditRow } from './types';

/**
 * 单用户明细: 批次 + 流水 + 单条调整。
 *
 * 独立组件而不是把状态塞进页面: 抽屉的批次/流水是「随用户切换而重拉」的数据,
 * 与列表的分页状态生命周期完全不同, 混在一起会让列表重新渲染时抽屉闪一下。
 */
export function CreditDetailDrawer({
  user,
  onClose,
}: {
  user: AdminCreditRow;
  onClose: () => void;
}) {
  const { data, loading, error, reload } = useCreditDetail(user.userId);
  const lots = data?.[0] ?? [];
  const ledger = data?.[1] ?? [];

  const requestClose = useDiscardConfirm(false, onClose);

  const lotColumns: Array<AdminColumn<AdminCreditLotRow>> = [
    {
      key: 'source',
      title: '来源',
      width: 100,
      render: (row) => <span className="text-xs">{SOURCE_LABELS[row.source] ?? row.source}</span>,
    },
    {
      key: 'amount',
      title: '剩余 / 总量',
      width: 140,
      render: (row) => (
        <span className="tabular-nums text-xs">
          {row.remainingCredits} / {row.totalCredits}
        </span>
      ),
    },
    {
      key: 'expireAt',
      title: '到期',
      width: 170,
      render: (row) =>
        row.expireAt ? (
          <span className="text-[12px] text-muted-foreground">{fmtTime(row.expireAt)}</span>
        ) : (
          <span className="text-[12px] text-muted-foreground">永久</span>
        ),
    },
    {
      key: 'createdAt',
      title: '创建时间',
      render: (row) => <span className="text-[12px] text-muted-foreground">{fmtTime(row.createdAt)}</span>,
    },
  ];

  const ledgerColumns: Array<AdminColumn<AdminCreditLedgerRow>> = [
    {
      key: 'createdAt',
      title: '时间',
      width: 170,
      render: (row) => <span className="text-[12px] tabular-nums text-muted-foreground">{fmtTime(row.createdAt)}</span>,
    },
    {
      key: 'type',
      title: '类型',
      width: 110,
      render: (row) => <span className="text-xs">{LEDGER_LABELS[row.type] ?? row.type}</span>,
    },
    {
      key: 'amount',
      title: '变动',
      width: 90,
      render: (row) => (
        <b className={cn('tabular-nums', row.amount > 0 ? 'text-success-text' : 'text-danger-text')}>
          {signed(row.amount)}
        </b>
      ),
    },
    {
      key: 'balanceAfter',
      title: '变动后可用余额',
      width: 110,
      render: (row) => <span className="tabular-nums text-xs">{row.balanceAfter}</span>,
    },
    {
      key: 'reason',
      title: '说明',
      render: (row) => (
        <span className="text-[12px] text-muted-foreground">
          {row.reason ?? '—'}
          {row.paymentOrderId ? (
            <>
              {' · '}
              <Link
                className="text-foreground hover:underline"
                to={adminOrderDetailHref(row.paymentOrderId)}
                title={row.paymentOrderId}
              >
                支付订单 {row.paymentOrderId.slice(-8)}
              </Link>
            </>
          ) : null}
          {row.billingOrderId ? (
            <>
              {' · '}
              <Link
                className="text-foreground hover:underline"
                to={adminBillingOrderDetailHref(row.billingOrderId)}
                title={row.billingOrderId}
              >
                生成账单 {row.billingOrderId.slice(-8)}
              </Link>
            </>
          ) : null}
          {row.taskId ? (
            <>
              {' · '}
              <Link className="text-foreground hover:underline" to={adminTaskHref(row.taskId)} title={row.taskId}>
                任务 {row.taskId.slice(-8)}
              </Link>
            </>
          ) : null}
        </span>
      ),
    },
  ];

  return (
    <>
    <Drawer
      title={`用户积分 · ${user.email}`}
      size="lg"
      open
      onClose={requestClose}
    >
      {error && data && <StaleError error={error} onRetry={() => void reload()} />}

      <DetailSection title="账户概要">
        <StatCards
          columns={4}
          className="mb-4"
          items={[
            { label: '当前余额', value: user.balance, hint: '可用积分' },
            { label: '累计入账', value: user.totalEarned, hint: '历史获得' },
            { label: '累计使用', value: user.totalConsumed, hint: '历史消耗' },
            {
              label: '可用批次',
              value: user.activeLots,
              hint: user.expiringSoon > 0 ? `${user.expiringSoon} 份即将到期` : '暂无临近到期',
              tone: user.expiringSoon > 0 ? 'warn' : undefined,
            },
          ]}
        />
        <Descriptions
          columns={2}
          inline
          items={[
            {
              label: '账号',
              value: (
                <Link className="text-foreground hover:underline" to={adminUserDetailHref(user.userId)}>
                  {user.email}
                </Link>
              ),
            },
            { label: '账号 ID', value: <code className="font-mono text-xs">{user.userId}</code> },
            {
              label: '相关记录',
              value: (
                <span className="flex flex-wrap gap-x-3">
                  <Link className="text-foreground hover:underline" to={adminOrderHref({ email: user.email })}>
                    订单记录
                  </Link>
                  <Link className="text-foreground hover:underline" to={adminTasksHref({ email: user.email })}>
                    任务记录
                  </Link>
                </span>
              ),
            },
            { label: '账号状态', value: <StatusTag status={user.status} showDot /> },
            { label: '30 天内到期', value: <span className="tabular-nums">{user.expiringSoon}</span> },
            { label: '最近到期', value: fmtTime(user.nearestExpiry) },
          ]}
        />
      </DetailSection>

      <DetailSection
        title="积分批次"
        className="mt-6"
      >
        {loading && !data ? (
          <SkeletonBody rows={4} />
        ) : error && !data ? (
          <ListError error={error} onRetry={() => void reload()} />
        ) : lots.length === 0 ? (
          <EmptyState title="暂无积分批次。" description="积分到账或调整后会显示在这里。" />
        ) : (
          <AdminDataTable<AdminCreditLotRow>
            rows={lots}
            columns={lotColumns}
            rowKey={(row) => row.id}
            loading={loading}
            density="compact"
            emptyText="该用户没有积分批次。"
          />
        )}
      </DetailSection>

      <DetailSection
        title={
          <div className="flex items-center justify-between gap-3">
            <span>积分明细</span>
            <Link
              className="text-[12px] font-normal text-foreground underline-offset-4 hover:underline"
              to={adminCreditHref({ userId: user.userId })}
            >
              查看全部记录
            </Link>
          </div>
        }
        className="mt-6"
      >
        {/*
          流水区不再重复报错: 批次区已经整块显示了同一次加载的失败原因,
          同一个错误在抽屉里出现两次只会让人以为两处各自坏了。
        */}
        {loading && !data ? (
          <SkeletonBody rows={4} />
        ) : error && !data ? null : ledger.length === 0 ? (
          <EmptyState
            title="暂无积分明细。"
            description="积分到账、使用或退回后会显示在这里。"
          />
        ) : (
          <AdminDataTable<AdminCreditLedgerRow>
            rows={ledger}
            columns={ledgerColumns}
            rowKey={(row) => row.id}
            loading={loading}
            density="compact"
            emptyText="没有符合条件的流水。"
          />
        )}
      </DetailSection>
    </Drawer>
    </>
  );
}
