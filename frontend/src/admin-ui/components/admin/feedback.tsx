import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  X,
} from 'lucide-react';
import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '../ui/pagination';
import { Progress } from '../ui/progress';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Badge } from '../ui/badge';
import { STATUS_META, type TagTone } from '../../../components/admin/statusMeta';
import { cn } from '../../lib/cn';
import { Button } from '../ui/button';

export type { TagTone };

/* ────────────────────────── 状态标签 ────────────────────────── */

const TAG_TONE_CLASS: Record<TagTone, string> = {
  success: 'bg-success-soft text-success-text',
  danger: 'bg-danger-soft text-destructive',
  warn: 'bg-warn-soft text-warn-text',
  brand: 'bg-surface-muted text-ink-mid',
  muted: 'bg-surface-muted text-ink-soft',
};

export function StatusTag({
  status,
  label,
  tone,
  showDot = false,
}: {
  status: string;
  label?: string;
  tone?: TagTone;
  showDot?: boolean;
}) {
  const meta = STATUS_META[status] ?? { label: status, tone: 'muted' as TagTone };
  return (
    <Badge
      variant="outline"
      data-status={status}
      className={cn(
        'rounded border-transparent px-1.5 py-0.5 text-[12px] leading-4 font-medium',
        TAG_TONE_CLASS[tone ?? meta.tone],
      )}
    >
      {showDot && (
        <span data-testid="status-dot" className="size-1.5 rounded-full bg-current" aria-hidden />
      )}
      {label ?? meta.label}
    </Badge>
  );
}

/* ────────────────────────── 提示条 ────────────────────────── */

const NOTICE_META = {
  info: { Icon: Info, cls: 'border-border bg-surface-hover text-ink-mid' },
  success: {
    Icon: CheckCircle2,
    cls: 'border-success-border bg-success-soft text-success-text',
  },
  warn: { Icon: AlertTriangle, cls: 'border-warn-border bg-warn-soft text-warn-text' },
  danger: {
    Icon: AlertTriangle,
    cls: 'border-danger-border bg-danger-soft text-destructive',
  },
  locked: { Icon: Lock, cls: 'border-border bg-surface-hover text-ink-faint' },
} as const;

export function Notice({
  tone = 'info',
  title,
  icon,
  children,
  className,
}: {
  tone?: 'info' | 'success' | 'warn' | 'danger' | 'locked';
  title?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const meta = NOTICE_META[tone];
  const rendered = icon === null ? null : (icon ?? <meta.Icon aria-hidden />);
  const hasIcon = Boolean(rendered);
  return (
    <Alert
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      className={cn(
        'mb-4 rounded-[8px] border px-3.5 py-2.5 text-[13px]',
        hasIcon ? 'grid-cols-[auto_1fr] gap-x-2.5' : 'grid-cols-1',
        meta.cls,
        className,
      )}
    >
      {rendered}
      {title && (
        <AlertTitle className={cn(!hasIcon && 'col-start-1', 'text-[13px] font-semibold')}>
          {title}
        </AlertTitle>
      )}
      {children && (
        <AlertDescription
          className={cn(!hasIcon && 'col-start-1', 'text-[13px] leading-5 text-current')}
        >
          {children}
        </AlertDescription>
      )}
    </Alert>
  );
}

/* ────────────────────────── 比例条 ────────────────────────── */

export function Meter({
  value,
  tone = 'brand',
  className,
  label,
  decorative = false,
}: {
  value: number;
  tone?: 'brand' | 'danger' | 'success' | 'warn';
  className?: string;
  label?: string;
  decorative?: boolean;
}) {
  const indicator =
    tone === 'danger'
      ? '[&>[data-slot=progress-indicator]]:bg-destructive'
      : tone === 'warn'
        ? '[&>[data-slot=progress-indicator]]:bg-warn'
        : tone === 'success'
          ? '[&>[data-slot=progress-indicator]]:bg-success'
          : '[&>[data-slot=progress-indicator]]:bg-primary';
  return (
    <Progress
      value={Math.max(0, Math.min(100, value))}
      aria-label={label}
      aria-hidden={decorative || undefined}
      className={cn(
        'h-2 gap-0 rounded-full bg-surface-muted [&>[data-slot=progress-indicator]]:rounded-full',
        indicator,
        className,
      )}
    />
  );
}

/* ────────────────────────── 键值描述 ────────────────────────── */

export function Descriptions({
  items,
  columns = 1,
  inline = false,
}: {
  items: Array<{ label: ReactNode; value: ReactNode }>;
  columns?: 1 | 2 | 3;
  inline?: boolean;
}) {
  /* 后台最低支持宽度 1280（docs/design/admin/admin-ui-design.md §5.3）：`sm:`（≥640）
     在支持区间内恒生效 ⇒ 直接落成列数，不保留断点前缀。 */
  const colClass = columns === 3 ? 'grid-cols-3' : columns === 2 ? 'grid-cols-2' : '';
  return (
    <dl data-testid="admin-desc" className={cn('grid grid-cols-1 gap-x-6 gap-y-3', colClass)}>
      {items.map((item, index) => (
        <div key={index} className={cn('min-w-0', inline && 'flex items-baseline gap-3')}>
          <dt className={cn('text-[12px] text-ink-faint', inline && 'w-20 shrink-0')}>
            {item.label}
          </dt>
          <dd
            className={
              inline
                ? 'min-w-0 flex-1 text-[13px] text-foreground'
                : 'mt-0.5 text-[13px] text-foreground'
            }
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ────────────────────────── 紧凑指标 ────────────────────────── */

export function MiniStat({
  label,
  value,
  tone,
  size = 'lg',
}: {
  label: ReactNode;
  value: ReactNode;
  tone?: 'success' | 'danger' | 'warn' | 'muted';
  size?: 'lg' | 'xl';
}) {
  return (
    <div className="min-w-0 px-4 py-3 first:pl-0 last:pr-0">
      <dt className="text-[12px] font-medium text-ink-faint">{label}</dt>
      <dd
        className={cn(
          'mt-1 leading-6 font-semibold tabular-nums',
          size === 'xl' ? 'text-[20px]' : 'text-[18px]',
          tone === 'success' && 'text-success-text',
          tone === 'danger' && 'text-destructive',
          tone === 'warn' && 'text-warn-text',
          tone === 'muted' && 'text-muted-foreground',
          !tone && 'text-foreground',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/* ────────────────────────── 分页 ────────────────────────── */

export function Pagination({
  page,
  totalPages,
  onChange,
  siblingCount = 1,
  className,
  previousLabel = '上一页',
  nextLabel = '下一页',
  'aria-label': ariaLabel = '分页',
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  siblingCount?: number;
  className?: string;
  previousLabel?: string;
  nextLabel?: string;
  'aria-label'?: string;
}) {
  const total = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), total);
  const start = Math.max(1, current - siblingCount);
  const end = Math.min(total, current + siblingCount);
  const pages: number[] = [];
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <PaginationRoot className={cn('mx-0 w-auto justify-start', className)} aria-label={ariaLabel}>
      <PaginationContent className="gap-1">
        <PaginationItem>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={current <= 1}
            onClick={() => onChange(current - 1)}
          >
            <ChevronLeft aria-hidden />
            {previousLabel}
          </Button>
        </PaginationItem>
        {start > 1 && (
          <PaginationItem>
            <PageCell page={1} current={current} onChange={onChange} />
          </PaginationItem>
        )}
        {start > 2 && (
          <PaginationItem>
            <PaginationEllipsis className="size-6 text-muted-foreground" />
          </PaginationItem>
        )}
        {pages.map((item) => (
          <PaginationItem key={item}>
            <PageCell page={item} current={current} onChange={onChange} />
          </PaginationItem>
        ))}
        {end < total - 1 && (
          <PaginationItem>
            <PaginationEllipsis className="size-6 text-muted-foreground" />
          </PaginationItem>
        )}
        {end < total && (
          <PaginationItem>
            <PageCell page={total} current={current} onChange={onChange} />
          </PaginationItem>
        )}
        <PaginationItem>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={current >= total}
            onClick={() => onChange(current + 1)}
          >
            {nextLabel}
            <ChevronRight aria-hidden />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </PaginationRoot>
  );
}

function PageCell({
  page,
  current,
  onChange,
}: {
  page: number;
  current: number;
  onChange: (page: number) => void;
}) {
  const active = page === current;
  return (
    <Button
      type="button"
      variant={active ? 'default' : 'ghost'}
      size="sm"
      aria-current={active ? 'page' : undefined}
      aria-label={`第 ${page} 页`}
      onClick={() => onChange(page)}
      className={cn('tabular-nums', active && 'font-medium')}
    >
      {page}
    </Button>
  );
}

/* ────────────────────────── 筛选条 ────────────────────────── */

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-testid="admin-filter"
      className={cn(
        'mb-3 flex flex-wrap items-center gap-2 rounded-[8px] border border-border bg-card px-3 py-2.5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FilterActions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-testid="admin-filter-actions"
      className={cn('ml-auto flex shrink-0 items-center gap-2', className)}
    >
      {children}
    </div>
  );
}

export interface AppliedFilter {
  key: string;
  label: string;
  onClear?: () => void;
}

export function AppliedFilters({
  items,
  onClearAll,
}: {
  items: AppliedFilter[];
  onClearAll?: () => void;
}) {
  if (items.length === 0) return null;
  return (
    <div
      data-testid="admin-filter-chips"
      className="flex basis-full flex-wrap items-center gap-1.5 pt-0.5"
      aria-label="已生效的筛选条件"
    >
      <span className="text-[13px] text-ink-faint">已筛选</span>
      {items.map((item) => (
        <Badge
          key={item.key}
          variant="outline"
          data-testid="admin-filter-chip"
          data-filter-key={item.key}
          title={item.label}
          className="max-w-[240px] rounded border-border bg-surface-hover px-1.5 py-0.5 text-[12px] font-normal text-ink-mid"
        >
          <span className="min-w-0 truncate">{item.label}</span>
          {item.onClear && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`清除筛选：${item.label}`}
              onClick={item.onClear}
              className="shrink-0 rounded-sm p-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
            >
              <X aria-hidden />
            </Button>
          )}
        </Badge>
      ))}
      {onClearAll && (
        <Button
          type="button"
          variant="link"
          size="xs"
          className="ml-1 h-auto p-0 text-[12px] text-ink-faint hover:text-foreground"
          onClick={onClearAll}
        >
          清除全部
        </Button>
      )}
    </div>
  );
}
