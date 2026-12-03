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
  STATUS_LABEL_OVERRIDE,
} from './constants';
import { adminOrderDetailHref, adminUserDetailHref, fmtTime, yuan } from './utils';
import type { AdminOrderRow } from './types';

interface UseOrderColumnsOptions {
  canMarkPaid: boolean;
  canDelete: boolean;
  canPaymentOperate: boolean;
  onOpenDetail: (id: string) => void;
  onAction: (kind: 'markPaid', row: AdminOrderRow) => void;
  onDelete: (row: AdminOrderRow) => void;
  onPaymentAction: (kind: 'query' | 'close', row: AdminOrderRow) => void;
}

/**
 * 订单列表列定义。
 *
 * 订单列表只展示订单和支付信息；退款由支付异常/退款复核工作台负责。
 */
export function useOrderColumns({
  canMarkPaid,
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
      title: '订单号',
      width: 160,
      render: (row) => (
        <div>
          <Link
            className="truncate rounded font-mono font-medium text-foreground hover:underline"
            to={adminOrderDetailHref(row.id)}
          >
            {row.orderNo}
          </Link>
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: '下单时间',
      width: 155,
      render: (row) => <span className="tabular-nums">{fmtTime(row.createdAt)}</span>,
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
      title: '状态',
      width: 105,
      render: (row) => <StatusTag status={row.status} label={STATUS_LABEL_OVERRIDE[row.status]} />,
    },
    {
      key: 'channel',
      title: '支付渠道',
      width: 105,
      render: (row) => (
        <div className="flex flex-col gap-0.5">
          <span className="truncate text-muted-foreground">
            {row.channel ? CHANNEL_LABELS[row.channel] ?? row.channel : '—'}
          </span>
          {row.lastError && <span className="truncate text-danger-text" title={row.lastError}>支付异常</span>}
        </div>
      ),
    },
    {
      key: 'paid',
      title: '实付金额',
      width: 105,
      render: (row) => <span className="tabular-nums">¥ {yuan(row.paidCents)}</span>,
    },
    {
      key: 'discount',
      title: '优惠金额',
      width: 105,
      render: (row) => row.discountCents > 0
        ? <span className="tabular-nums text-muted-foreground">-¥ {yuan(row.discountCents)}</span>
        : <span className="text-muted-foreground">—</span>,
    },
    {
      key: 'items',
      title: '商品',
      width: 145,
      render: (row) => {
        return row.membershipPlanName ? (
          <span className="block truncate" title={row.membershipPlanName}>{row.membershipPlanName}</span>
        ) : (
          <div className="text-muted-foreground">
            {/*
             * 直接给商品名而不是「N 件商品」：运营在商品卡上点「N 单」跳过来，
             * 首先要确认这几单买的确实是那个 SKU。多件时取首个 + 计数。
             */}
            <span
              className="block max-w-[170px] truncate"
              title={row.items.map((item) => `${item.name}（${item.sku}）`).join('\n')}
            >
              {row.items[0]?.name ?? `${row.itemCount} 件商品`}
              {row.items.length > 1 ? ` 等 ${row.items.length} 件` : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'credits',
      title: '积分',
      width: 85,
      render: (row) => row.grantedCredits > 0 ? `+${row.grantedCredits}` : '—',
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
            <RowMenu label={`订单 ${row.orderNo} 更多操作`} items={moreItems} />
          </div>
        );
      },
    },
  ];
}
