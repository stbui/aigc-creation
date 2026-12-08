import { ExternalLink, GitBranch, ImageOff, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  DetailSection,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  StatusTag,
  type TagTone,
} from './components';
import type { AdminTaskDetail, AdminTaskRouteAttempt } from './types';
import { TaskBillingOrders } from './TaskBillingOrders';
import { TaskModelCalls } from './TaskModelCalls';
import {
  adminModelCallsHref,
  cn,
  formatDateTime,
  formatDuration,
} from './utils';

const PRE_CONNECTION_FAILURES = new Set([
  'outbound_invalid_url',
  'outbound_blocked_host',
  'outbound_dns_failed',
  'outbound_proxy_invalid',
  'outbound_connection_refused',
  'outbound_network_unreachable',
  // 历史数据里曾把建连前网络失败统一记成这个码。
  'outbound_network',
]);

type AttemptMeta = {
  label: string;
  tone: TagTone;
  note: string;
};

/**
 * 线路记录的展示语义。
 *
 * `dispatchState` 是运行时安全切的唯一依据；这里只把它翻译成运营能读懂
 * 的结论。建连前失败额外优先识别，因为存量记录可能仍是
 * `submission_unknown`，但事实是请求从未到达上游。
 */
function attemptMeta(attempt: AdminTaskRouteAttempt): AttemptMeta {
  if (PRE_CONNECTION_FAILURES.has(attempt.failureCode)) {
    return {
      label: '通道连接失败',
      tone: 'warn',
      note: '请求未到达模型服务，可切换通道；无后续通道时系统自动退款。',
    };
  }
  if (attempt.status === 'succeeded') {
    return {
      label: '模型服务已完成',
      tone: 'success',
      note: '模型服务已完成生成并返回结果。',
    };
  }
  if (attempt.status === 'dispatching' && attempt.dispatchState === 'accepted') {
    return {
      label: '模型服务已接收',
      tone: 'brand',
      note: '模型服务已接收请求，正在等待结果。',
    };
  }
  if (attempt.status === 'failed' && attempt.dispatchState === 'rejected_no_job') {
    return {
      label: '模型服务未接收',
      tone: 'warn',
      note: '已确认模型服务未接收任务，可以切换通道。',
    };
  }
  if (
    attempt.dispatchState === 'submission_unknown' ||
    (attempt.status === 'failed' && attempt.dispatchState === 'not_sent')
  ) {
    return {
      label: '结果不明',
      tone: 'danger',
      note: '请求状态待确认；为避免重复扣费，不能自动重发，需要结合生成账单处理。',
    };
  }
  if (attempt.status === 'selected' || attempt.dispatchState === 'not_sent') {
    return {
      label: '已选择，未发送',
      tone: 'muted',
      note: '已选定模型通道，但请求尚未发送。',
    };
  }
  return {
    label: attempt.status || '状态未知',
    tone: 'muted',
    note: '该通道记录尚未进入已知终态。',
  };
}

function durationOf(attempt: AdminTaskRouteAttempt): number | null {
  if (!attempt.completedAt) return null;
  const started = Date.parse(attempt.startedAt);
  const completed = Date.parse(attempt.completedAt);
  if (!Number.isFinite(started) || !Number.isFinite(completed)) return null;
  return Math.max(0, completed - started);
}

function AttemptItem({ attempt }: { attempt: AdminTaskRouteAttempt }) {
  const meta = attemptMeta(attempt);
  const duration = durationOf(attempt);

  return (
    <li className="relative flex gap-3">
      <span
        className={cn(
          'relative z-10 mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
          meta.tone === 'success'
            ? 'border-success-text bg-success-soft text-success-text'
            : meta.tone === 'danger'
              ? 'border-danger-text bg-danger-soft text-danger-text'
              : meta.tone === 'warn'
                ? 'border-warn-border bg-warn-soft text-warn-text'
                : 'border-border bg-surface-muted text-muted-foreground',
        )}
        aria-hidden
      >
        <GitBranch className="size-3" />
      </span>
      <div className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-[12px] font-medium text-foreground tabular-nums">
              第 {attempt.routeRun} 轮 · 第 {attempt.attemptNumber} 次
            </span>
            <StatusTag
              status={`attempt-${attempt.status}-${attempt.dispatchState}`}
              label={meta.label}
              tone={meta.tone}
            />
          </div>
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {duration === null ? '耗时未知' : formatDuration(duration)}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-1 gap-x-5 gap-y-1.5 text-[12px] sm:grid-cols-2">
          <div className="min-w-0">
            <span className="text-muted-foreground">模型通道：</span>
            <code className="break-all font-mono text-foreground">{attempt.channelId || '—'}</code>
          </div>
          <div className="min-w-0">
            <span className="text-muted-foreground">通道模型：</span>
            <code className="break-all font-mono text-foreground">
              {attempt.channelModelId || '—'}
            </code>
          </div>
          <div className="min-w-0">
          <span className="text-muted-foreground">开始时间：</span>
            <span className="text-foreground tabular-nums">{formatDateTime(attempt.startedAt)}</span>
          </div>
          <div className="min-w-0">
          <span className="text-muted-foreground">结束时间：</span>
            <span className="text-foreground tabular-nums">
              {formatDateTime(attempt.completedAt)}
            </span>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <span className="text-muted-foreground">模型服务请求号：</span>
            <code className="break-all font-mono text-foreground">
              {attempt.providerRequestId || '—'}
            </code>
          </div>
        </div>

        <p
          className={cn(
            'mt-2 rounded-md px-2.5 py-2 text-[12px] leading-5',
            meta.tone === 'danger'
              ? 'bg-danger-soft text-danger-text'
              : meta.tone === 'success'
                ? 'bg-success-soft text-success-text'
                : 'bg-warn-soft text-warn-text',
          )}
        >
          {meta.note}
        </p>

        {(attempt.failureCode || attempt.failureMessage) && (
          <div className="mt-2 min-w-0 text-[12px] leading-5">
            {attempt.failureCode && (
              <div className="font-mono text-danger-text">{attempt.failureCode}</div>
            )}
            {attempt.failureMessage && (
              <p
                className="line-clamp-3 break-words text-muted-foreground"
                title={attempt.failureMessage}
              >
                {attempt.failureMessage}
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

function RouteAttempts({ task, attempts }: { task: AdminTaskDetail; attempts: AdminTaskRouteAttempt[] }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <h4 className="text-[13px] font-semibold text-foreground">通道尝试</h4>
          <span className="text-[12px] text-muted-foreground">
            {attempts.length > 0 ? `共 ${attempts.length} 次` : '暂无通道尝试'}
          </span>
        </div>
        <Link
          className="inline-flex items-center gap-1 text-[12px] text-foreground hover:underline"
          to={adminModelCallsHref({ taskId: task.id })}
        >
          查看全部模型调用记录
          <ExternalLink className="size-3" aria-hidden />
        </Link>
      </div>

      {attempts.length === 0 ? (
        <Empty className="gap-4 border border-dashed py-6">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-8 text-muted-foreground/70">
              <GitBranch className="size-4" aria-hidden />
            </EmptyMedia>
            <EmptyDescription className="text-[12px]">
              该任务尚未记录通道派发。排队任务或历史任务可能没有 RouteAttempt 快照。
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="flex flex-col gap-2">
          {attempts.map((attempt) => (
            <AttemptItem key={attempt.id} attempt={attempt} />
          ))}
        </ol>
      )}
    </div>
  );
}

function ChainSummary({
  task,
  attempts,
  canReadBilling,
  canReadModelCalls,
}: {
  task: AdminTaskDetail;
  attempts: AdminTaskRouteAttempt[];
  canReadBilling: boolean;
  canReadModelCalls: boolean;
}) {
  const lastAttempt = attempts[attempts.length - 1];
  const outputState = task.outputAsset
    ? '产出已落盘'
    : task.status === 'succeeded'
      ? '已完成但无产出'
      : '尚未产出';
  const items = [
    { label: '提交', value: formatDateTime(task.createdAt) },
    {
      label: '生成账单',
      value: canReadBilling ? '见下方生成账单' : '无生成账单查看权限',
    },
    {
      label: '通道派发',
      value: lastAttempt
        ? `${attempts.length} 次 · 最近 ${attemptMeta(lastAttempt).label}`
        : '暂无通道记录',
    },
    {
      label: '模型调用',
      value: canReadModelCalls ? '见下方调用记录' : '无模型调用查看权限',
    },
    { label: '产出结果', value: outputState },
  ];

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 rounded-lg border border-border bg-surface-hover px-2.5 py-2">
          <div className="text-[12px] text-muted-foreground">{item.label}</div>
          <div className="mt-0.5 break-words text-[12px] font-medium text-foreground">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * 任务详情里的全链路排障区。
 *
 * 一个任务从提交到终态的实体分散在 GenerationTask / RouteAttempt /
 * BillingOrder / ApiCallLog；这里按 taskId 把它们放入同一抽屉。账单和
 * 模型调用仍使用各自权限与接口，避免 task.read 隐式扩大成财务读取权限。
 */
export function TaskFullChain({
  task,
  canReadBilling,
  canReadModelCalls,
}: {
  task: AdminTaskDetail;
  canReadBilling: boolean;
  canReadModelCalls: boolean;
}) {
  /*
   * 兼容前后端发布不同步：旧版任务详情没有 routeAttempts 字段。
   * 缺失时按“暂无线路快照”展示，不能因一次灰度发布让整个抽屉崩溃。
   */
  const attempts = task.routeAttempts ?? [];
  return (
    <DetailSection
      title="全链路"
      note="提交 → 生成账单 → 派发 → 调用 → 产出 → 结算"
    >
      <div className="flex flex-col gap-4">
        <ChainSummary
          task={task}
          attempts={attempts}
          canReadBilling={canReadBilling}
          canReadModelCalls={canReadModelCalls}
        />

        <RouteAttempts task={task} attempts={attempts} />
        <TaskBillingOrders taskId={task.id} canRead={canReadBilling} />
        <TaskModelCalls taskId={task.id} canRead={canReadModelCalls} />

        <Alert>
          {task.outputAsset ? (
            <ImageIcon className="text-success-text" aria-hidden />
          ) : (
            <ImageOff aria-hidden />
          )}
          <AlertDescription>产出：{outputStateFor(task)}</AlertDescription>
        </Alert>
      </div>
    </DetailSection>
  );
}

function outputStateFor(task: AdminTaskDetail): string {
  if (task.outputAsset) {
    return `已落盘，素材 ID ${task.outputAsset.id}，可在下方预览或前往素材库。`;
  }
  if (task.status === 'succeeded') return '任务标记为成功，但未关联产出素材，需要检查落盘链路。';
  if (task.status === 'failed') return '任务失败，未产出素材。';
  if (task.status === 'cancelled') return '任务已取消，未生成作品。';
  return '尚未产出，任务可能仍在排队或进行中。';
}
