import { useEffect, useState } from 'react';
import { FRESHNESS_STYLE } from './constants';
import { since, freshness } from './utils';
import { useAdmin, useToast, useAdminResource } from './hooks';
import { AlertTriangle, CheckCircle2, CircleDashed, Play, Save } from 'lucide-react';

import { adminSchedulerApi, adminSettingsApi } from './api';

import {
  AdminPage,
  ActionButton,
  RefreshButton,
  EmptyState,
  ListError,
  Notice,
  PageSkeleton,
  Panel,
  StaleError,
  ToneBadge,
  cn,
  NumberField,
  SwitchField,
} from '~/admin-ui/components/admin';
import type { AdminSchedulerTask } from '../../../types/api';

/** 相对时间 —— 运维看的是「多久没跑了」，不是绝对时间 */

/** 上次没跑成功 → 用醒目色；从未跑过 → 灰色 */

/**
 * 三态的视觉表达：边框色 + 图标。
 *
 * 只有「失败」染红 —— 从未执行只是「还没到点」，多数是部署后首轮未触发，
 * 一律标红会让真正失败的条目失去分量。
 */

/**
 * 定时任务 (admin-prd.md §3.18 B-90 / M9.5)。
 *
 * 这个页面的核心价值：**让「静默失败」变得可见**。
 * 一个没人看得出已经挂了三个月的定时任务，比没有调度更危险 ——
 * 所有人都会以为它在跑。
 */
export function AdminSchedulerPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('setting.write');

  const [busy, setBusy] = useState(false);
  const [config, setConfig] = useState<Record<string, boolean | number>>({});
  const [configBusy, setConfigBusy] = useState(false);

  /*
   * 手动刷新的反馈与竞态保护都由 `useAdminResource` 提供 ——
   * 手写 load 容易漏掉「开始时置 loading」，失败后点重试就没反应。
   */
  const { data, loading, error, reload } = useAdminResource(() => adminSchedulerApi.status());
  const { data: settings } = useAdminResource(() => adminSettingsApi.read());

  useEffect(() => {
    const items = settings?.groups.find((group) => group.key === 'scheduler')?.items ?? [];
    if (items.length)
      setConfig(
        Object.fromEntries(items.map((item) => [item.key, item.value as boolean | number])),
      );
  }, [settings]);

  const saveConfig = async () => {
    setConfigBusy(true);
    try {
      await adminSettingsApi.update({ settings: config });
      toast.success('定时任务配置已保存');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setConfigBusy(false);
    }
  };

  useEffect(() => {
    /*
     * 每 30 秒轮询：调度器是分钟级节奏，太频繁没意义，太稀疏会漏看故障。
     * 轮询走 silent —— 否则「刷新」按钮每 30 秒自己闪一次转圈，
     * 时间久了没人再把它当操作反馈。
     */
    const timer = setInterval(() => void reload({ silent: true }), 30_000);
    return () => clearInterval(timer);
  }, [reload]);

  /** 手动触发是幂等的，按产品要求直接执行，不再弹窗二次确认 */
  const runNow = async (target: AdminSchedulerTask) => {
    setBusy(true);
    try {
      const result = await adminSchedulerApi.run(target.name);
      if (result.status === 'skipped') {
        toast.error(result.reason ?? `「${target.label}」未执行`);
      } else if (result.status === 'failed') {
        toast.error(result.reason ?? `「${target.label}」执行失败`);
      } else {
        toast.success(`「${target.label}」已手动执行`);
      }
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /*
   * 页头照常渲染：加载期间标题与说明就该在位。
   * 之前的守卫整页替换，首屏先闪一段没有标题的灰条，再冒出完整页面 ——
   * 骨架该占住位置，不是把版面清空。
   */
  if (loading && !data) {
    return (
      <PageSkeleton
        title="定时任务"
        description="订单超时关闭、积分到期回收、备份与保留期清理的统一调度"
        actions={<RefreshButton disabled />}
        panels={2}
        panelRows={5}
      />
    );
  }
  if (error && !data) return <ListError error={error} onRetry={() => void reload()} />;
  if (!data) return <EmptyState title="暂无调度信息" />;

  const failing = data.failing;
  const failingLabels = data.tasks
    .filter((task) => failing.includes(task.name))
    .map((task) => `${task.label}（${task.consecutiveFailures} 次）`)
    .join('、');
  const failedCount = data.tasks.filter((task) => task.consecutiveFailures > 0).length;
  const succeededCount = data.tasks.filter((task) => task.lastSuccess === true).length;
  const pendingCount = data.tasks.filter((task) => task.lastRunAt === null).length;

  return (
    <AdminPage
      title="定时任务"
      description="订单超时关闭、积分到期回收、备份与保留期清理的统一调度"
      actions={<RefreshButton loading={loading} onRefresh={reload} />}
    >
      {/*
       * 刷新失败但手上有旧数据：保留内容，但必须明说「这是上次的」——
       * 静默展示过期状态正是本页最需要防的事。
       */}
      {error && <StaleError error={error} onRetry={() => void reload()} />}

      <div className="grid gap-3 md:grid-cols-3" data-testid="admin-scheduler-summary">
        <Panel title="正常运行" note="最近一次执行成功">
          <div className="flex items-center gap-2 text-2xl font-semibold text-success-text">
            <CheckCircle2 className="size-5" aria-hidden />
            {succeededCount}
            <span className="text-sm font-normal text-muted-foreground">个任务</span>
          </div>
        </Panel>
        <Panel title="需要关注" note="存在连续失败">
          <div
            className={cn(
              'flex items-center gap-2 text-2xl font-semibold',
              failedCount > 0 ? 'text-danger-text' : 'text-foreground',
            )}
          >
            <AlertTriangle className="size-5" aria-hidden />
            {failedCount}
            <span className="text-sm font-normal text-muted-foreground">个任务</span>
          </div>
        </Panel>
        <Panel title="尚未执行" note="通常发生在服务刚启动时">
          <div className="flex items-center gap-2 text-2xl font-semibold text-muted-foreground">
            <CircleDashed className="size-5" aria-hidden />
            {pendingCount}
            <span className="text-sm font-normal text-muted-foreground">个任务</span>
          </div>
        </Panel>
      </div>

      {/* 连续失败置顶告警：这正是「没人看出调度已挂」的解药 */}
      {failing.length > 0 && (
        <Notice
          tone="danger"
          title={`${failing.length} 个任务连续失败`}
          icon={<AlertTriangle className="size-4 shrink-0" aria-hidden />}
        >
          <p>涉及：{failingLabels}</p>
          <p>调度器不会因为单个任务失败而停止其它任务；请检查该任务的错误详情和依赖服务。</p>
        </Notice>
      )}

      <Panel
        title="任务列表"
        note="调度器每分钟检查一次，各任务按自身间隔执行；单个任务失败不影响其它任务"
        extra={
          writable ? (
            <ActionButton icon={Save} disabled={configBusy} onClick={() => void saveConfig()}>
              保存配置
            </ActionButton>
          ) : undefined
        }
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.tasks.map((task) => {
            const style = FRESHNESS_STYLE[freshness(task)];
            const Icon = style.Icon;
            return (
              <div
                key={task.name}
                data-testid="admin-task-row"
                data-task={task.name}
                className={cn(
                  'flex min-h-48 flex-col gap-4 rounded-xl border p-4 shadow-sm',
                  style.row,
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={cn('mt-0.5 shrink-0', style.icon)}>
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium text-foreground">{task.label}</span>
                    <code className="mt-1 block font-mono text-[12px] text-muted-foreground">
                      {task.name}
                    </code>
                  </div>
                  {task.consecutiveFailures > 0 && (
                    <ToneBadge tone="danger">连续失败 {task.consecutiveFailures}</ToneBadge>
                  )}
                </div>

                <div className="min-w-0 text-[12px] leading-4 text-muted-foreground">
                  <div>
                    上次执行：{since(task.lastRunAt)}
                    {task.lastDurationMs !== null && ` · 耗时 ${task.lastDurationMs}ms`}
                  </div>
                  {task.totalRuns > 0 && <div className="mt-1">累计执行：{task.totalRuns} 次</div>}
                  {task.lastError && (
                    <div
                      className="mt-2 break-words rounded-md bg-danger-soft px-2 py-1.5 font-mono text-danger-text"
                      title={task.lastError}
                    >
                      {task.lastError}
                    </div>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                  <div className="flex items-center gap-2">
                    {/*
                     * 有些任务按设计不可手动触发（备份 / 清理会写库）。什么都不显示
                     * 会让人以为「按钮丢了」，补一句「定时执行」把空位说明白。
                     */}
                    {!data.manuallyRunnable.includes(task.name) ? (
                      <span className="text-[12px] text-muted-foreground">定时执行</span>
                    ) : writable ? (
                      <ActionButton
                        variant="secondary"
                        icon={Play}
                        disabled={busy}
                        onClick={() => void runNow(task)}
                      >
                        立即执行
                      </ActionButton>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">仅查看</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <SwitchField
                    checked={config[`scheduler.${task.name}.enabled`] !== false}
                    disabled={!writable || config[`scheduler.${task.name}.enabled`] === undefined}
                    onChange={(value) =>
                      setConfig((current) => ({
                        ...current,
                        [`scheduler.${task.name}.enabled`]: value,
                      }))
                    }
                    ariaLabel={`${task.label}自动执行`}
                  />
                  <NumberField
                    value={config[`scheduler.${task.name}.intervalMinutes`] as number | undefined}
                    min={1}
                    max={10080}
                    disabled={
                      !writable || config[`scheduler.${task.name}.intervalMinutes`] === undefined
                    }
                    onChange={(value) =>
                      value !== undefined &&
                      setConfig((current) => ({
                        ...current,
                        [`scheduler.${task.name}.intervalMinutes`]: value,
                      }))
                    }
                    ariaLabel={`${task.label}执行间隔（分钟）`}
                    className="w-24"
                  />
                  <span className="text-[12px] text-muted-foreground">自动执行 · 分钟</span>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="设计说明" note="为什么这些能手动触发、哪些不能">
        <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs leading-5 text-muted-foreground">
          <li>
            <strong className="text-foreground">可手动触发</strong>：订单超时关闭、积分到期回收。
            两者都是「扫一批已到期的」，重复执行不产生副作用 —— 这是幂等的前提。
          </li>
          <li>
            <strong className="text-foreground">不可手动触发</strong>：备份、保留期清理。
            它们会写文件或删数据，被随意触发可能覆盖可用备份或误删未到期数据。
          </li>
          <li>
            <strong className="text-foreground">失败隔离</strong>：每个任务独立捕获异常。
            早期版本用一个大 try 包住全部任务，结果备份一抛错，订单超时关闭就被跳过 ——
            订单不关闭会直接影响用户看到的可用金额。
          </li>
          <li>
            <strong className="text-foreground">节流</strong>：订单关闭最短间隔 5 分钟、积分回收 10
            分钟。订单超时是 30 分钟粒度，再密也没意义，而回收涉及多次写库。
          </li>
        </ul>
      </Panel>
    </AdminPage>
  );
}
