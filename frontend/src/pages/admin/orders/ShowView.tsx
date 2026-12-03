import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ActionButton, AdminDrawer, Descriptions, DetailSection, StatusTag } from './components';
import {
  CHANNEL_LABELS,
  PAYMENT_STATUS_LABELS,
  STATUS_LABEL_OVERRIDE,
} from './constants';
import { adminCreditHref, adminTasksHref, adminUserDetailHref, cn, fmtTime, yuan } from './utils';
import { useOne } from './useOne';
import type { AdminOrderDetail, AdminOrderRow } from './types';

/** 详情抽屉里的一条时间线记录：状态点 + 主行 + 灰色补充行 */
function RecordRow({
  head,
  meta,
  state = 'done',
  action,
}: {
  head: ReactNode;
  meta: ReactNode;
  /** 未成功的流水/退款用灰点：既保留时间线，又不假装它已经成立 */
  state?: 'done' | 'pending';
  action?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5 px-3 py-2">
      <span
        className={cn(
          'mt-1.5 size-1.5 shrink-0 rounded-full',
          state === 'done' ? 'bg-success-text' : 'bg-muted-foreground/40',
        )}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-foreground">{head}</span>
        <span className="mt-0.5 block text-[12px] leading-4 text-muted-foreground">{meta}</span>
      </span>
      {action && <span className="shrink-0">{action}</span>}
    </li>
  );
}

/**
 * 把详情投影成列表行。
 *
 * 深链进入时目标订单不一定在当前筛选页里，不能用 `rows.find` 决定动作是否
 * 可用；列表行只是动作弹窗需要的字段集合，详情里都有。
 */
function rowFromDetail(detail: AdminOrderDetail): AdminOrderRow {
  return {
    id: detail.id,
    orderNo: detail.orderNo,
    userId: detail.userId,
    userEmail: detail.user.email,
    status: detail.status,
    channel: detail.channel,
    totalCents: detail.totalCents,
    discountCents: detail.discountCents,
    paidCents: detail.paidCents,
    refundedCents: detail.refundedCents,
    grantedCredits: detail.grantedCredits,
    itemCount: detail.items.length,
    items: detail.items.map((item) => ({
      name: item.nameSnapshot,
      sku: item.skuSnapshot,
    })),
    paymentCount: detail.payments.length,
    lastError: detail.lastError,
    // 订单行类型仍保留兼容字段；订单管理页面不展示退款信息。
    refundState: null,
    /*
     * 退款状态与列表列同源：命中任意一笔退款单即取最需要人管的那个。
     * 详情里带了完整退款单列表，这里直接聚合。
     */
    membershipPlanCode: detail.membershipPlan?.code ?? null,
    membershipPlanName: detail.membershipPlan?.name ?? null,
    createdAt: detail.createdAt,
    paidAt: detail.paidAt,
  };
}

/**
 * 深链意图的自动打开器。
 *
 * 只打开弹窗、不提交；用 ref 防止详情刷新后重复弹出。
 *
 * `confirmRefund`（渠道退款结果核对）**刻意不自动打开任何确认框**：
 * 这个动作有两个方向（已退款 / 退款失败），自动弹出其中一个等于替运营
 * 选了方向，而「确认已退款」会立刻扣积分、改订单状态。这里只把抽屉打开，
 * 由运营看完退款记录后在下方的两个按钮上自行选择。
 */
function OrderIntentAutoOpen({
  detail,
  intent,
  canMarkPaid,
  onAction,
}: {
  detail: AdminOrderDetail;
  intent: 'markPaid' | 'refund' | 'confirmRefund';
  canMarkPaid: boolean;
  onAction: (kind: 'markPaid', row: AdminOrderRow) => void;
}) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    if (intent === 'markPaid' && canMarkPaid && detail.status === 'pending') {
      fired.current = true;
      onAction('markPaid', rowFromDetail(detail));
      return;
    }
  }, [canMarkPaid, detail, intent, onAction]);

  return null;
}

/**
 * 订单详情抽屉（ShowView）。
 *
 * 数据获取（useOne）走 `./useOne`：详情与列表筛选是两套生命周期，不能用
 * `rows.find` 决定能否打开；动作仍回到页面统一走确认弹窗，避免同一笔订单出现
 * 两个确认入口。`useOne` 只按 detailId 拼 fetcher，真正的取数 / 竞态 / 失败
 * 语义仍由 AdminDrawer 内部的 `useDetailData` 承担（与参考页 billing-orders、
 * users 同口径，不为详情另写一个会重复拉取的 useOne）。
 */
export function ShowView({
  detailId,
  rows,
  canMarkPaid,
  canPaymentOperate,
  initialIntent,
  onClose,
  onAction,
  onPaymentAction,
}: {
  detailId: string | null;
  rows: AdminOrderRow[];
  canMarkPaid: boolean;
  /** `payment.operate`：渠道查单 / 关单 */
  canPaymentOperate: boolean;
  /** 从工单/工作台带 `intent` 进入时，详情加载后自动打开对应动作 */
  initialIntent?: 'markPaid' | null;
  onClose: () => void;
  onAction: (kind: 'markPaid', row: AdminOrderRow) => void;
  onPaymentAction: (kind: 'query' | 'close', row: AdminOrderRow) => void;
}) {
  const detailFetcher = useOne(detailId);

  return (
    <AdminDrawer<AdminOrderDetail>
      open={detailId !== null}
      title="订单详情"
      onClose={onClose}
      fetcher={detailFetcher}
      footer={(d) => {
        const row = rows.find((o) => o.id === d.id) ?? rowFromDetail(d);
        const markPaid = canMarkPaid && d.status === 'pending';
        /*
         * 查单/关单只对未支付订单成立（后端硬校验）。免费订单没有支付渠道可查，
         * 仍可关闭 —— 与后端 `canQuery` 的口径一致。
         */
        const syncPayment = canPaymentOperate && d.status === 'pending' && d.channel !== 'free';
        const closePayment = canPaymentOperate && d.status === 'pending';
        // 无可执行动作时不渲染空页脚，避免详情底部留下无意义的空白操作条
        if (!markPaid && !syncPayment && !closePayment) return null;
        return (
          <>
            {markPaid && (
              <ActionButton variant="default" size="sm" onClick={() => onAction('markPaid', row)}>
                标记为已支付
              </ActionButton>
            )}
            {syncPayment && (
              <ActionButton
                variant="secondary"
                size="sm"
                onClick={() => onPaymentAction('query', row)}
              >
                同步渠道状态
              </ActionButton>
            )}
            {closePayment && (
              <ActionButton
                variant="secondary"
                size="sm"
                onClick={() => onPaymentAction('close', row)}
              >
                关闭订单
              </ActionButton>
            )}
          </>
        );
      }}
    >
      {(d) => (
        <div className="flex flex-col gap-6">
          {initialIntent && (
            <OrderIntentAutoOpen
              detail={d}
              intent={initialIntent}
              canMarkPaid={canMarkPaid}
              onAction={onAction}
            />
          )}
          {/*
           * 下单/发起支付失败原因（Order.lastError）。这是运营判断「为什么这笔单
           * 停在待支付」的第一手信息：支付开关关闭、渠道未配置、渠道下单报错
           * 都会落在这里，成功发起后清空。
           */}
          {d.lastError && (
            <div
              className="rounded-lg border border-danger-soft bg-danger-soft/10 px-3 py-2 text-[12px] leading-5 text-danger-text"
              role="status"
            >
              <span className="font-medium">最近一次支付异常：</span>
              {d.lastError}
            </div>
          )}
          <DetailSection title="订单信息">
            <Descriptions
              columns={2}
              inline
              items={[
                {
                  label: '订单号',
                  value: <code className="font-mono text-xs">{d.orderNo}</code>,
                },
                {
                  label: '状态',
                  value: <StatusTag status={d.status} label={STATUS_LABEL_OVERRIDE[d.status]} />,
                },
                { label: '下单时间', value: fmtTime(d.createdAt) },
              ]}
            />
          </DetailSection>

          <DetailSection title="用户信息">
            <div className="rounded-lg border border-border bg-card px-3 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 text-[12px] text-muted-foreground">用户名称</span>
                    <span className="truncate font-medium text-foreground" title={d.user.name ?? undefined}>
                      {d.user.name || '未设置'}
                    </span>
                  </div>
                  <div className="mt-1 flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 text-[12px] text-muted-foreground">邮箱</span>
                    <Link
                      className="truncate text-[13px] text-foreground hover:underline"
                      to={adminUserDetailHref(d.userId)}
                      title={d.user.email}
                    >
                      {d.user.email}
                    </Link>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[12px]">
                  <Link
                    className="rounded-md border border-border px-2 py-1 text-foreground hover:bg-surface-hover"
                    to={adminCreditHref({ userId: d.userId, email: d.user.email })}
                  >
                    积分账本
                  </Link>
                  <Link
                    className="rounded-md border border-border px-2 py-1 text-foreground hover:bg-surface-hover"
                    to={adminTasksHref({ email: d.user.email })}
                  >
                    任务记录
                  </Link>
                </div>
              </div>
            </div>
          </DetailSection>

          <DetailSection title="商品信息">
            {d.membershipPlan && (
              <div className="mb-3 rounded-lg border border-border bg-surface-muted px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="min-w-0">
                    <span className="mr-2 text-[12px] text-muted-foreground">会员套餐</span>
                    <span className="font-medium text-foreground">{d.membershipPlan.name}</span>
                  </div>
                  <span className="text-[12px] text-muted-foreground">
                    {d.membershipPlan.durationDays} 天 · 每月 {d.membershipPlan.monthlyCredits} 积分
                    <span className={d.membershipAppliedAt ? 'text-success-text' : 'text-danger-text'}>
                      {' '}· {d.membershipAppliedAt ? '权益已发放' : '权益尚未发放'}
                    </span>
                  </span>
                </div>
              </div>
            )}
            {d.items.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {d.items.map((it) => (
                  <li
                    key={it.id}
                    className="grid gap-3 rounded-lg border border-border bg-card px-3 py-3"
                  >
                    <div className="grid min-w-0 gap-1.5">
                      <div className="grid min-w-0 grid-cols-[52px_minmax(0,1fr)] items-baseline gap-2">
                        <span className="text-[12px] text-muted-foreground">商品名称</span>
                        <span className="truncate font-medium text-foreground" title={it.nameSnapshot}>
                          {it.nameSnapshot}
                        </span>
                      </div>
                      <div className="grid min-w-0 grid-cols-[52px_minmax(0,1fr)] items-baseline gap-2">
                        <span className="text-[12px] text-muted-foreground">SKU</span>
                        <code className="truncate font-mono text-[12px] text-muted-foreground" title={it.skuSnapshot}>
                          {it.skuSnapshot}
                        </code>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 border-t border-border-row pt-2.5 text-[12px]">
                      <div className="min-w-0">
                        <div className="text-muted-foreground">单价</div>
                        <div className="mt-0.5 truncate tabular-nums text-foreground">¥ {yuan(it.priceCentsSnapshot)}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-muted-foreground">数量</div>
                        <div className="mt-0.5 truncate tabular-nums text-foreground">{it.quantity}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-muted-foreground">积分</div>
                        <div className="mt-0.5 truncate tabular-nums text-foreground">+{it.creditsSnapshot}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : !d.membershipPlan ? <p className="text-xs text-muted-foreground">暂无商品明细</p> : null}
          </DetailSection>

          <DetailSection title="支付信息">
            <Descriptions columns={2} inline items={[
              { label: '订单金额', value: <span className="tabular-nums">¥ {yuan(d.totalCents)}（{d.totalCents} 分）</span> },
              { label: '优惠', value: <span>¥ {yuan(d.discountCents)}{d.coupon ? ` · 券 ${d.coupon.code}` : ''}{d.campaign ? ` · 活动 ${d.campaign.name}` : ''}</span> },
              { label: '实付', value: <span className="tabular-nums">¥ {yuan(d.paidCents)}</span> },
              { label: '发放积分', value: <span className="tabular-nums">{d.grantedCredits}</span> },
              { label: '支付渠道', value: d.channel ? CHANNEL_LABELS[d.channel] ?? d.channel : '—' },
              { label: '支付时间', value: d.paidAt ? fmtTime(d.paidAt) : '未支付' },
              { label: '支付时限', value: fmtTime(d.expiresAt) },
            ]} />
            <h3 className="mt-4 mb-2 text-xs font-medium text-foreground">支付流水</h3>
            {d.payments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                尚无支付记录。订单未支付，或渠道回调尚未到达。
              </p>
            ) : (
              <ul className="divide-y divide-border-row rounded-lg border border-border">
                {d.payments.map((p) => (
                  <RecordRow
                    key={p.id}
                    state={p.status === 'succeeded' ? 'done' : 'pending'}
                    head={
                      <>
                        {CHANNEL_LABELS[p.channel] ?? p.channel} · ¥ {yuan(p.amountCents)}
                        {/*
                         * 状态必须有文字：圆点颜色是唯一的编码时，读屏用户
                         * 和色弱用户都拿不到「这笔到底成没成」。
                         */}
                        <span
                          className={
                            p.status === 'succeeded'
                              ? 'text-[12px] text-success-text'
                              : 'text-[12px] text-warn-text'
                          }
                        >
                          {' '}
                          · {PAYMENT_STATUS_LABELS[p.status] ?? p.status}
                        </span>
                      </>
                    }
                    meta={
                      <>
                        <code className="font-mono">{p.payTransactionId}</code>
                        {p.sandboxScenario ? ` · 沙箱/${p.sandboxScenario}` : ''}
                        {/* 失败原因优先取 lastError；历史数据可能只有 message */}
                        {p.lastError ?? p.message ? ` · ${p.lastError ?? p.message}` : ''} ·{' '}
                        {fmtTime(p.createdAt)}
                      </>
                    }
                  />
                ))}
              </ul>
            )}
          </DetailSection>
        </div>
      )}
    </AdminDrawer>
  );
}
