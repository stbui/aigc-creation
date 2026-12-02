/**
 * 列表态：空态 / 首屏失败 / 刷新失败。
 *
 * 三者原先都挤在 `blocks.tsx` 里，与页头、面板、统计卡混在一起；页面只关心
 * 「这页没有数据时显示什么」，所以单独成文件，`blocks.tsx` 回到纯骨架。
 */

import { AlertTriangle, Inbox, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Button } from '../ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../ui/empty';

/** 空态：说明为什么空 + 下一步能做什么，不留一片白。 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Empty className={cn('gap-4 border-0 px-6 py-14', className)}>
      <EmptyHeader className="gap-2">
        <EmptyMedia variant="icon" className="mb-1 size-10 bg-surface-muted text-ink-600">
          <Inbox aria-hidden />
        </EmptyMedia>
        <EmptyTitle className="text-[14px] font-medium tracking-normal text-ink-mid">
          {title}
        </EmptyTitle>
        {description && (
          <EmptyDescription className="max-w-md text-[13px] leading-5">
            {description}
          </EmptyDescription>
        )}
      </EmptyHeader>
      {action && <EmptyContent className="gap-0">{action}</EmptyContent>}
    </Empty>
  );
}

/** 首屏失败：没有任何可用数据，只能重试。 */
export function ListError({
  error,
  onRetry,
  className,
}: {
  error: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Alert
      variant="destructive"
      className={cn(
        'flex flex-col items-center gap-3 rounded-[8px] border-danger-border bg-danger-soft px-6 py-12 text-center',
        className,
      )}
    >
      <AlertTriangle aria-hidden />
      <AlertTitle className="col-auto min-h-0 text-[14px] text-foreground">加载失败</AlertTitle>
      <AlertDescription className="col-auto max-w-md text-[13px] leading-5 text-ink-faint">
        {error}
      </AlertDescription>
      {onRetry && (
        <div className="mt-1">
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            <RotateCcw data-icon="inline-start" aria-hidden />
            重试
          </Button>
        </div>
      )}
    </Alert>
  );
}

/**
 * 刷新失败、但手上有上一次成功的数据。补一句话说明「这页是旧的」。
 */
export function StaleError({
  error,
  onRetry,
  className,
}: {
  error: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Alert
      role="status"
      aria-live="polite"
      className={cn(
        'mb-4 rounded-[8px] border-warn-border bg-warn-soft px-3 py-2.5 text-[13px] text-warn-text',
        className,
      )}
    >
      <AlertTriangle aria-hidden />
      <AlertTitle className="text-[13px] text-warn-text">
        刷新失败，下面是上一次成功获取的数据
      </AlertTitle>
      <AlertDescription className="text-[13px] text-warn-text/80">
        {error}
        {onRetry && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRetry}
            className="ml-2 h-7 px-2 text-warn-text hover:bg-warn-soft hover:text-warn-text"
          >
            重试
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

/**
 * 统一异步内容的前置状态。
 *
 * 只决定“没有可用内容时”该显示什么：首屏加载、首屏失败或真正空态。已有
 * 内容时不遮掉旧内容，刷新失败通过 `stale` 叠在内容前面；成功态本身仍由
 * 调用方渲染，避免把业务内容塞进状态组件。
 */
export function AdminAsyncState({
  loading,
  error,
  hasData,
  onRetry,
  loadingFallback,
  emptyTitle = '暂无数据',
  emptyDescription,
  emptyAction,
  stale,
  children,
}: {
  loading: boolean;
  error?: string | null;
  hasData: boolean;
  onRetry?: () => void;
  loadingFallback: ReactNode;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  stale?: ReactNode;
  children: ReactNode;
}) {
  if (loading && !hasData) {
    return <div aria-busy="true">{loadingFallback}</div>;
  }

  if (error && !hasData) {
    return <ListError error={error} onRetry={onRetry} />;
  }

  if (!hasData) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <>
      {error && stale ? stale : null}
      {children}
    </>
  );
}
