import { Link } from 'react-router-dom';
import {
  ActionButton,
  RowMenu,
  StatusTag,
  type AdminColumn,
  type RowMenuItem,
} from './components';
import {
  CHANNEL_LABELS,
  REFUND_STATE_TONES,
  REFUND_STATUS_LABELS,
  STATUS_LABEL_OVERRIDE,
} from './constants';
import { adminOrderDetailHref, adminUserDetailHref, fmtTime, yuan } from './utils';
import type { AdminOrderRow } from './types';

interface UseOrderColumnsOptions {
  canMarkPaid: boolean;
  canRefund: boolean;
  canDelete: boolean;
  canPaymentOperate: boolean;
  onOpenDetail: (id: string) => void;
  onAction: (kind: 'markPaid' | 'refund', row: AdminOrderRow) => void;
  onDelete: (row: AdminOrderRow) => void;
  onPaymentAction: (kind: 'query' | 'close', row: AdminOrderRow) => void;
}

/**
 * 订单列表列定义。
 *
 * 退款状态与订单状态是两个维度，单列紧挨状态列而不是放最右 —— 右侧操作列固定，
 * 表宽超出时会被压在下面，而筛选恰好能按退款状态筛，筛得出来却看不见原因最容易
 * 让人以为筛选坏了。操作列里查单 / 关单 / 删除收进「更多」，避免挤掉高频的核销 / 退款。
 */
export function useOrderColumns({
  canMarkPaid,
  canRefund,
  canDelete,
  canPaymentOperate,
  onOpenDetail,
  onAction,
  onDelete,
  onPaymentAction,
}: UseOrderColumnsOptions): Array<AdminColumn<AdminOrderRow>> {
  return [
    {
      key: 'orderNo',
      title: '订单号 / 下单时间',
      width: 192,
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <Link
            className="truncate rounded font-mono font-medium text-foreground hover:underline"
            to={adminOrderDetailHref(row.id)}
          >
            {row.orderNo}
          </Link>
          <span className="text-muted-foreground">{fmtTime(row.createdAt)}</span>
        </div>
      ),
    },
    {
      key: 'user',
      title: '用户',
      width: 135,
      render: (row) => (
        <Link
          className="block max-w-[160px] truncate font-medium text-foreground transition-colors hover:text-foreground hover:underline"
          to={adminUserDetailHref(row.userId)}
          title={row.userEmail}
        >
          {row.userEmail}
        </Link>
      ),
    },
    {
      key: 'status',
      title: '状态 / 渠道',
      width: 105,
      render: (row) => (
        <div className="flex flex-col items-start gap-0.5">
          <StatusTag status={row.status} label={STATUS_LABEL_OVERRIDE[row.status]} />
          <span className="max-w-[110px] truncate text-muted-foreground">
            {row.channel ? CHANNEL_LABELS[row.channel] ?? row.channel : '—'}
          </span>
          {/*
           * 发起支付失败：不打开详情也要能看出「这笔单为什么一直没付」。
           * 完整原因放 title 与详情抽屉，列表只占一行红字，避免撑高行高。
           */}
          {row.lastError && (
            <span className="max-w-[110px] truncate text-danger-text" title={row.lastError}>
              支付异常
            </span>
          )}
        </div>
      ),
    },
    {
      /*
       * 退款状态列：退款单状态与订单状态是两个维度 —— 渠道异步退款时订单
       * 仍是「已支付」，不单列一列就「筛得出却看不出是哪单」。
       */
      key: 'refundState',
      title: '退款状态',
      width: 100,
      render: (row) =>
        row.refundState ? (
          <StatusTag
            status={`refund-${row.refundState}`}
            tone={REFUND_STATE_TONES[row.refundState]}
            label={REFUND_STATUS_LABELS[row.refundState]}
          />
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: 'paid',
      title: '实付 / 优惠',
      width: 135,
      render: (row) => {
        const extra = [
          row.refundedCents > 0 ? `已退 ¥ ${yuan(row.refundedCents)}` : '',
          row.discountCents > 0 ? `优惠 -¥ ${yuan(row.discountCents)}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <div className="flex flex-col gap-0.5">
            <span className="tabular-nums">¥ {yuan(row.paidCents)}</span>
            <span
              className={
                row.refundedCents > 0
                  ? 'max-w-[140px] truncate text-danger-text'
                  : 'max-w-[140px] truncate text-muted-foreground'
              }
              title={extra || undefined}
            >
              {extra || '无优惠'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'items',
      title: '商品 / 积分',
      width: 125,
      render: (row) => {
        const credits = row.grantedCredits > 0 ? `+${row.grantedCredits} 积分` : '无积分';
        return row.membershipPlanName ? (
          <div className="flex flex-col gap-0.5">
            <span className="max-w-[170px] truncate" title={row.membershipPlanName}>
              {row.membershipPlanName}
            </span>
            <span
              className="max-w-[170px] truncate text-muted-foreground"
              title={`${row.membershipPlanCode} · ${credits}`}
            >
              {row.membershipPlanCode} · {credits}
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5 text-muted-foreground">
            {/*
             * 直接给商品名而不是「N 件商品」：运营在商品卡上点「N 单」跳过来，
             * 首先要确认这几单买的确实是那个 SKU。多件时取首个 + 计数。
             */}
            <span
              className="max-w-[170px] truncate"
              title={row.items.map((item) => `${item.name}（${item.sku}）`).join('\n')}
            >
              {row.items[0]?.name ?? `${row.itemCount} 件商品`}
              {row.items.length > 1 ? ` 等 ${row.items.length} 件` : ''}
            </span>
            <span>{credits}</span>
          </div>
        );
      },
    },
    {
      key: 'paidAt',
      title: '支付时间',
      /* 与「下单时间」同宽：完整时间 19 字符，135 会折行 */
      width: 170,
      render: (row) =>
        row.paidAt ? (
          <span className="tabular-nums">{fmtTime(row.paidAt)}</span>
        ) : (
          <span className="text-muted-foreground">未支付</span>
        ),
    },
    {
      key: 'ops',
      title: '操作',
      width: 155,
      /* 固定在最右, 保证滚动时高频动作仍可见 */
      fixed: 'right',
      render: (row) => {
        /*
         * 支付域的查单/关单只对未支付订单成立：查单以渠道事实为准（可能立即
         * 入账），关单只停止继续等待支付。两者收进「更多」，避免操作列在
         * 已有核销/退款时被挤到横向滚动区外。
         */
        const canQuery = row.status === 'pending' && row.channel !== 'free';
        const canClose = row.status === 'pending';
        const canRemove =
          canDelete &&
          (row.status === 'pending' || row.status === 'cancelled') &&
          row.paymentCount === 0;

        const moreItems: RowMenuItem[] = [];
        if (canPaymentOperate && canQuery) {
          moreItems.push({
            key: 'query',
            label: '同步状态',
            onSelect: () => onPaymentAction('query', row),
          });
        }
        if (canPaymentOperate && canClose) {
          moreItems.push({
            key: 'close',
            label: '关闭订单',
            danger: true,
            onSelect: () => onPaymentAction('close', row),
          });
        }
        if (canRemove) {
          moreItems.push({
            key: 'delete',
            label: '删除',
            danger: true,
            separator: moreItems.length > 0,
            onSelect: () => onDelete(row),
          });
        }

        return (
          <div className="flex items-center gap-1">
            <ActionButton variant="ghost" size="sm" onClick={() => onOpenDetail(row.id)}>
              详情
            </ActionButton>
            {/*
             * 动作按状态出现而非置灰: 「未支付才能核销」「已支付才能退款」都是
             * 后端硬校验, 给一个点不动的按钮只会让人反复试。
             */}
            {row.status === 'pending' && canMarkPaid && (
              <ActionButton variant="ghost" size="sm" onClick={() => onAction('markPaid', row)}>
                核销
              </ActionButton>
            )}
            {(row.status === 'paid' || row.status === 'partial_refunded') &&
              row.paidCents > row.refundedCents &&
              row.refundState !== 'processing' &&
              canRefund && (
                <ActionButton
                  variant="destructive"
                  size="sm"
                  onClick={() => onAction('refund', row)}
                >
                  退款
                </ActionButton>
              )}
            <RowMenu label={`订单 ${row.orderNo} 更多操作`} items={moreItems} />
          </div>
        );
      },
    },
  ];
}
