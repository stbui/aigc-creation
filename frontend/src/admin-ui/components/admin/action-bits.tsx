import type { MouseEvent, ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

/* 动作与说明件：动作按钮、图标按钮、色调徽标、悬停说明。 */

export function ActionButton({
  children,
  onClick,
  variant = 'default',
  size = 'sm',
  disabled = false,
  icon: Icon,
  className,
  type = 'button',
  form,
  ariaLabel,
  ariaPressed,
  ariaExpanded,
  asChild = false,
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'xs' | 'sm' | 'md' | 'default';
  disabled?: boolean;
  icon?: React.ComponentType<{
    className?: string;
    'data-icon'?: 'inline-start' | 'inline-end';
    'aria-hidden'?: boolean;
  }>;
  className?: string;
  type?: 'button' | 'submit';
  form?: string;
  ariaLabel?: string;
  ariaPressed?: boolean;
  ariaExpanded?: boolean;
  /** 把按钮外观交给子元素（如 `<Link>`）；导航必须保留链接语义 */
  asChild?: boolean;
}) {
  const s = size === 'md' ? 'default' : size;
  /*
   * asChild 时由子元素（如 `<Link>`）持有原生语义，`type` / `form` 只属于
   * `<button>`，不能透传过去。动作回调和可访问属性仍然保留。
   */
  const nativeProps = asChild ? {} : { type, form, disabled };
  /*
   * Radar 皮肤里 `secondary` 就是白底 + 细线的「带边界次级动作」，与
   * `outline` 在内容区看起来一致；保留页面既有的 `outline` 写法，
   * 统一落到 secondary，避免同一层级的按钮在灰底上变成透明底。
   */
  const v: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' =
    variant === 'outline' ? 'secondary' : variant;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (asChild && disabled) {
      // Slot 不能接收原生 disabled 属性；同时拦截鼠标和键盘触发的 click，
      // 否则“禁用”的 Link 仍然会导航。
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.();
  };
  return (
    <Button
      {...nativeProps}
      variant={v}
      size={s}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      aria-disabled={asChild && disabled ? true : undefined}
      tabIndex={asChild && disabled ? -1 : undefined}
      asChild={asChild}
      className={cn(asChild && disabled && 'pointer-events-none opacity-60', className)}
      onClick={handleClick}
    >
      {asChild ? (
        children
      ) : (
        <>
          {Icon ? <Icon data-icon="inline-start" aria-hidden /> : null}
          {children}
        </>
      )}
    </Button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  title,
  size = 'sm',
  disabled = false,
  onClick,
  className,
}: {
  icon: React.ComponentType<{
    className?: string;
    'data-icon'?: 'inline-start' | 'inline-end';
    'aria-hidden'?: boolean;
  }>;
  label: string;
  title?: string;
  size?: 'xs' | 'sm' | 'md';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const sizes = { xs: 'size-7', sm: 'size-8', md: 'size-9' } as const;
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      aria-label={label}
      title={title ?? label}
      onClick={onClick}
      className={cn(
        'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
        sizes[size],
        className,
      )}
    >
      <Icon aria-hidden />
    </Button>
  );
}

export function ToneBadge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'brand' | 'success' | 'warn' | 'danger';
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-surface-muted text-ink-soft',
    brand: 'bg-surface-muted text-ink-mid',
    success: 'bg-success-soft text-success-text',
    warn: 'bg-warn-soft text-warn-text',
    danger: 'bg-danger-soft text-destructive',
  };
  return (
    <Badge
      variant="outline"
      className={cn(
        'rounded border-transparent px-1.5 py-0.5 text-[12px] leading-4 font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </Badge>
  );
}

export function HelpTip({ tip, children }: { tip: ReactNode; children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="查看说明"
            className="inline-flex cursor-help items-center rounded border-0 bg-transparent p-0 text-inherit outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {children}
          </button>
        </TooltipTrigger>
        <TooltipContent
          sideOffset={6}
          className="admin-portal admin-scope max-w-[340px] rounded-[8px] border border-border bg-primary px-3 py-2 text-[12px] leading-relaxed text-primary-foreground [&_svg]:bg-primary [&_svg]:fill-primary"
        >
          {tip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
