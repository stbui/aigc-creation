import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ActionButton,
  Button,
  Descriptions,
  DetailSection,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
  Notice,
  SkeletonBody,
  StatusTag,
  useDetailData,
} from './components';
import { adminBillingOrdersApi } from './api';
import { BILLING_MODE_LABELS, REFUND_REASON_LABELS, STATUS_LABELS, STATUS_TONES } from './constants';
import {
  adminModelCallsHref,
  adminTaskHref,
  adminUserDetailHref,
  fmtTime,
  toCredits,
  toCreditsInput,
} from './utils';
import { ResolveForm, hasResolveReason } from './ResolveForm';
import type { ResolveAction } from './useBillingActions';

interface ShowViewProps {
  detailId: string | null;
  resolvable: boolean;
  action: ResolveAction;
  onActionChange: (action: ResolveAction) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
  resolving: boolean;
  onClose: () => void;
  onResolve: (id: string) => void;
}

/**
 * 账单详情与人工核对（抽屉）。
 *
 * 抽屉用 shadcn `Drawer`（vaul）标准件；取数仍走 `useDetailData`：深链 `?id=`
 * 指向的账单不在当前页时，抽屉自己拉详情并给出加载 / 失败重试态，页面不再维护
 * 「列表行复用 + 单独兜底请求 + 找不到时的提示文案」三套状态。
 *
 * 金额全部是只读快照：核对只在「结算 / 全额退款」之间选，页面不给改金额入口。
 * 内容按「身份 → 金额 → 用量追踪 → 处置」分节，排障时自上而下读一遍就是链路。
 */
export function ShowView({
  detailId,
  resolvable,
  action,
  onActionChange,
  reason,
  onReasonChange,
  resolving,
  onClose,
  onResolve,
}: ShowViewProps) {
  const fetcher = useCallback(async () => {
    if (!detailId) throw new Error('账单不存在');
    return adminBillingOrdersApi.get(detailId);
  }, [detailId]);
  const { data: detail, loading, error, retry } = useDetailData(detailId !== null, fetcher);

  const canSubmit = hasResolveReason(reason);

  return (
    <DrawerRoot
      open={detailId !== null}
      direction="right"
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DrawerContent data-testid="admin-drawer">
        <DrawerHeader>
          <DrawerTitle>账单详情</DrawerTitle>
          <DrawerDescription className="sr-only">账单金额、用量与人工核对</DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
          {loading ? (
            <SkeletonBody rows={6} />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center" aria-live="polite">
              <p className="font-medium">详情加载失败</p>
              <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
              <Button variant="secondary" size="sm" onClick={retry}>
                重试
              </Button>
            </div>
          ) : detail ? (
            <div className="flex flex-col gap-4 py-2">
              <DetailSection title="账单与身份">
                <Descriptions
                  columns={2}
                  items={[
                    {
                      label: '账单 ID',
                      value: <span className="font-mono text-xs">{detail.id}</span>,
                    },
                    {
                      label: '状态',
                      value: (
                        <StatusTag
                          status={detail.status}
                          tone={STATUS_TONES[detail.status] ?? 'muted'}
                          label={STATUS_LABELS[detail.status] ?? detail.status}
                        />
                      ),
                    },
                    {
                      label: '用户',
                      value: detail.userId ? (
                        <span className="flex min-w-0 items-center gap-2">
                          <Link
                            className="truncate text-foreground hover:underline"
                            to={adminUserDetailHref(detail.userId)}
                          >
                            {detail.userEmail || detail.userId}
                          </Link>
                          <span className="truncate font-mono text-xs text-muted-foreground">
                            {detail.userId}
                          </span>
                        </span>
                      ) : (
                        '—'
                      ),
                    },
                    {
                      label: '任务',
                      value: detail.taskId ? (
                        <Link
                          className="font-mono text-xs text-foreground hover:underline"
                          to={adminTaskHref(detail.taskId)}
                        >
                          {detail.taskId}
                        </Link>
                      ) : (
                        '—'
                      ),
                    },
                    { label: '前台模型', value: detail.model || '—' },
                    {
                      label: '能力 / 场景',
                      value: `${detail.capability}${detail.scene ? ` · ${detail.scene}` : ''}`,
                    },
                    { label: '用户分组', value: detail.userGroup || 'default' },
                    {
                      label: '渠道',
                      value: detail.channelId ? (
                        <Link
                          className="text-foreground hover:underline"
                          to={adminModelCallsHref({ channelId: detail.channelId })}
                          title="查看该渠道的上游调用记录"
                        >
                          {detail.channelName || detail.channelId}
                        </Link>
                      ) : (
                        '—'
                      ),
                    },
                    { label: '渠道模型', value: detail.channelModelName || detail.channelModelId || '—' },
                    { label: '价格档', value: detail.priceTierId || '—' },
                  ]}
                />
              </DetailSection>

              <DetailSection title="金额（只读快照）" note="口径由计费服务决定，页面不重算。">
                <Descriptions
                  columns={2}
                  items={[
                    {
                      label: '计费方式',
                      value: `${BILLING_MODE_LABELS[detail.billingMode] ?? detail.billingMode} · 数量 ${detail.quantity}`,
                    },
                    { label: '单价', value: `${toCreditsInput(detail.unitPriceMicrocredits)} 积分` },
                    { label: '倍率', value: `${detail.multiplierBasisPoints / 100}%` },
                    { label: '预留金额', value: `${toCredits(detail.reservedAmountMicrocredits)} 积分` },
                    { label: '实际金额', value: `${toCredits(detail.actualAmountMicrocredits)} 积分` },
                    { label: '已退金额', value: `${toCredits(detail.refundedAmountMicrocredits)} 积分` },
                    {
                      label: '退款归类',
                      value: detail.refundReason
                        ? (REFUND_REASON_LABELS[detail.refundReason] ?? detail.refundReason)
                        : '—',
                    },
                    {
                      label: '成本',
                      value: detail.costConfigured
                        ? `${toCredits(detail.costAmountMicrocredits)} 积分`
                        : '未配置成本价',
                    },
                  ]}
                />
              </DetailSection>

              <DetailSection title="用量与追踪">
                <Descriptions
                  columns={2}
                  items={[
                    {
                      label: 'Token 用量',
                      value: detail.usageAvailable
                        ? `输入 ${detail.inputTokens} · 输出 ${detail.outputTokens} · 缓存 ${detail.cachedTokens}（${detail.usageSource}）`
                        : '无用量数据',
                    },
                    {
                      label: '开始 / 结算',
                      value: `${fmtTime(detail.startedAt)} / ${fmtTime(detail.settledAt)}`,
                    },
                    { label: '退款时间', value: fmtTime(detail.refundedAt) },
                    {
                      label: '核对批次',
                      value: <span className="font-mono text-xs">{detail.reviewBatchId || '—'}</span>,
                    },
                    {
                      label: '上游请求号',
                      value: (
                        <span className="font-mono text-xs">{detail.providerRequestId || '—'}</span>
                      ),
                    },
                  ]}
                />
              </DetailSection>

              {detail.errorText && (
                <Notice tone="danger" title="失败原因">
                  {detail.errorText}
                </Notice>
              )}
              {detail.resolutionNote && (
                <Notice tone="info" title="人工核对记录">
                  {detail.resolutionNote}
                  {detail.resolvedBy ? `（操作人 ${detail.resolvedBy}）` : ''}
                </Notice>
              )}

              {resolvable && detail.reviewable ? (
                <DetailSection title="人工核对">
                  <ResolveForm
                    action={action}
                    onActionChange={onActionChange}
                    reason={reason}
                    onReasonChange={onReasonChange}
                    reasonLabel="核对依据"
                    reasonPlaceholder="填写核对依据、渠道回执或工单号（必填）"
                  />
                </DetailSection>
              ) : (
                !detail.reviewable && (
                  <Notice tone="info" title="当前不可人工核对">
                    仅结果不明、超时运行，或预授权对应任务已失败/取消，且尚未产生作品、也不在补交付中的账单可核对。
                  </Notice>
                )
              )}
            </div>
          ) : null}
        </div>

        <DrawerFooter>
          <ActionButton variant="secondary" size="sm" onClick={onClose} disabled={resolving}>
            关闭
          </ActionButton>
          {resolvable && detail?.reviewable && (
            <ActionButton
              variant="default"
              size="sm"
              disabled={resolving || !canSubmit}
              onClick={() => onResolve(detail.id)}
            >
              {resolving ? '处理中…' : action === 'refund' ? '确认退款' : '确认结算'}
            </ActionButton>
          )}
        </DrawerFooter>
      </DrawerContent>
    </DrawerRoot>
  );
}
