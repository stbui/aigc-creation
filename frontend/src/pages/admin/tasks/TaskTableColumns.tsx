import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ActionButton, StatusTag, type AdminColumn } from './components';
import { assetThumbUrl } from './api';
import {
  adminBillingOrdersHref,
  adminTasksHref,
  formatDateTime,
  formatDuration,
  isActiveStatus,
  isTerminalStatus,
  retryBlockOf,
  shortId,
  taskCapabilityLabel,
  taskErrorLabel,
} from './utils';
import { useToast } from './hooks';
import type { AdminTaskRow, TaskActionKind } from './types';

interface UseTaskTableColumnsOptions {
  can: (permission: string) => boolean;
  onOpenDetail: (id: string) => void;
  onAction: (kind: TaskActionKind, task: AdminTaskRow) => void;
}

/** 任务宽表的列定义；展示逻辑与页面编排分离，避免筛选和写操作状态反复重算。 */
export function useTaskTableColumns({
  can,
  onOpenDetail,
  onAction,
}: UseTaskTableColumnsOptions) {
  const toast = useToast();

  const copyTaskId = useCallback(async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success('任务 ID 已复制');
    } catch {
      toast.error('复制失败', '浏览器未授权剪贴板访问，请手动选择文本复制。');
    }
  }, [toast]);

  return useMemo<Array<AdminColumn<AdminTaskRow>>>(
    () => [
      {
        key: 'task',
        title: '任务',
        width: 132,
        cellTitle: (row) => row.id,
        render: (row) => (
          <div className="flex min-w-0 items-center gap-2">
            {row.thumbnailUrl ? (
              <img
                className="size-7 shrink-0 rounded border border-border object-cover"
                src={assetThumbUrl(row.thumbnailUrl, 96)}
                alt=""
                loading="lazy"
              />
            ) : (
              <div className="size-7 shrink-0 rounded border border-dashed border-border bg-surface-muted" />
            )}
            <button
              type="button"
              className="cursor-pointer truncate rounded font-mono text-[12px] text-muted-foreground hover:text-foreground hover:underline"
              title="复制完整任务 ID"
              aria-label={`复制任务 ID ${row.id}`}
              onClick={() => void copyTaskId(row.id)}
            >
              {shortId(row.id)}
            </button>
          </div>
        ),
      },
      {
        key: 'capability',
        title: '生成类型',
        width: 120,
        sortable: true,
        cellTitle: (row) =>
          `${taskCapabilityLabel(row.capability, row.capabilityName)} · ${row.capability}`,
        render: (row) => (
          <span className="block truncate">
            {taskCapabilityLabel(row.capability, row.capabilityName)}
          </span>
        ),
      },
      {
        key: 'status',
        title: '状态',
        width: 92,
        sortable: true,
        cellTitle: (row) =>
          row.status === 'failed' && row.errorCode ? taskErrorLabel(row.errorCode) : undefined,
        render: (row) => <StatusTag status={row.status} />,
      },
      {
        key: 'user',
        title: '用户邮箱',
        width: 156,
        cellTitle: (row) => row.user.email,
        render: (row) => (
          <Link
            className="block truncate text-foreground hover:underline"
            title="按用户邮箱筛选任务"
            to={adminTasksHref({ email: row.user.email })}
          >
            {row.user.email}
          </Link>
        ),
      },
      {
        key: 'project',
        title: '项目',
        width: 128,
        cellTitle: (row) => row.project.name,
        render: (row) => (
          <Link
            className="block truncate text-foreground hover:underline"
            to={adminTasksHref({ projectId: row.project.id })}
          >
            {row.project.name}
          </Link>
        ),
      },
      {
        key: 'durationMs',
        title: '耗时',
        width: 76,
        align: 'right',
        cellTitle: (row) => (row.status === 'running' ? '任务进行中，耗时仍在增长' : undefined),
        render: (row) => (
          <span className="text-[12px] tabular-nums whitespace-nowrap">
            {formatDuration(row.durationMs)}
          </span>
        ),
      },
      {
        key: 'createdAt',
        title: '创建时间',
        width: 140,
        sortable: true,
        render: (row) => (
          <span className="block truncate text-[12px] tabular-nums text-muted-foreground">
            {formatDateTime(row.createdAt)}
          </span>
        ),
      },
      {
        key: 'ops',
        title: '操作',
        width: 196,
        /* 固定在最右，保证滚动时主操作仍可见。 */
        fixed: 'right',
        render: (row) => {
          const removable = isTerminalStatus(row.status) && can('task.delete');
          /*
           * 不可重试的任务（账单结果不明 / 42206）不再给一颗点了必 409 的按钮，
           * 而是引导去核对生成账单。判定与后端共用同一份口径，这里只做展示。
           */
          const retryBlock = row.status === 'failed' ? retryBlockOf(row) : null;
          const billingReviewable =
            retryBlock?.code === 'billing_uncertain' || retryBlock?.code === 'result_uncertain';
          return (
            <div className="flex items-center gap-1 whitespace-nowrap">
              <ActionButton variant="ghost" size="sm" onClick={() => onOpenDetail(row.id)}>
                详情
              </ActionButton>
              {/*
               * 重试/终止按状态出现，而不是一律置灰：
               * 「仅失败任务可重试」是后端硬校验，给一个点不动的按钮只会让人反复试。
               * 删除同样按状态与权限平铺，风险由确认弹窗承担；平铺态最多三颗
               * （详情 + 重试 + 删除），列宽按此预留。
               */}
              {row.status === 'failed' && can('task.retry') && !retryBlock && (
                <ActionButton variant="ghost" size="sm" onClick={() => onAction('retry', row)}>
                  重试
                </ActionButton>
              )}
              {row.status === 'failed' && can('task.retry') && retryBlock && (
                billingReviewable && can('billing_order.read') ? (
                  <ActionButton variant="ghost" size="sm" asChild>
                    <Link
                      to={adminBillingOrdersHref({ taskId: row.id })}
                      title={retryBlock.reason}
                    >
                      核对生成账单
                    </Link>
                  </ActionButton>
                ) : (
                  <span
                    className="px-2 text-[12px] text-muted-foreground"
                    title={retryBlock.reason}
                  >
                    不可重试
                  </span>
                )
              )}
              {isActiveStatus(row.status) && can('task.cancel') && (
                <ActionButton
                  variant="destructive"
                  size="sm"
                  onClick={() => onAction('cancel', row)}
                >
                  终止
                </ActionButton>
              )}
              {removable && (
                <ActionButton
                  variant="ghost"
                  size="sm"
                  ariaLabel={`删除任务 ${shortId(row.id)}`}
                  className="text-muted-foreground hover:bg-danger-soft hover:text-danger-text"
                  onClick={() => onAction('delete', row)}
                >
                  删除
                </ActionButton>
              )}
            </div>
          );
        },
      },
    ],
    [can, onAction, onOpenDetail, copyTaskId],
  );
}
