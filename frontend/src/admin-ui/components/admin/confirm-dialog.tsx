import type { ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

export function ConfirmDialog({
  testId = 'admin-confirm-action',
  open,
  title,
  description,
  impact,
  body,
  danger = false,
  confirmText = '确认',
  loading = false,
  confirmDisabled = false,
  extra,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  impact?: string[];
  body?: ReactNode;
  testId?: string;
  danger?: boolean;
  confirmText?: string;
  loading?: boolean;
  confirmDisabled?: boolean;
  extra?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const hasImpact = (impact?.length ?? 0) > 0;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent
        data-testid={testId}
        className="min-w-0 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border-border p-5 shadow-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)
            ?.querySelector<HTMLElement>('[data-confirm-cancel]')
            ?.focus();
        }}
      >
        <AlertDialogHeader className="min-w-0 w-full gap-2">
          <AlertDialogTitle className="text-[15px] leading-5">{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription asChild>
              <div className="min-w-0 max-w-full break-words text-[12.5px] leading-5 [overflow-wrap:anywhere]">
                {description}
              </div>
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>

        {hasImpact && (
          <Alert className="min-w-0 max-w-full border-border-row bg-surface-hover px-3 py-2.5">
            <AlertTitle className="text-[12.5px] leading-5 text-foreground">影响范围</AlertTitle>
            <AlertDescription className="text-[13px] leading-5">
              <ul className="flex flex-col gap-1 pl-4">
                {impact!.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {body}
        {extra}

        <AlertDialogFooter className="min-w-0">
          <AlertDialogCancel data-confirm-cancel disabled={loading}>
            取消
          </AlertDialogCancel>
          <AlertDialogAction
            variant={danger ? 'destructive' : 'default'}
            disabled={loading || confirmDisabled}
            onClick={(event) => {
              // 请求结束后再由父级关闭，避免加载期间弹框提前消失。
              event.preventDefault();
              onConfirm();
            }}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function BatchDeleteDialog({
  count,
  maxCount,
  ...props
}: Pick<
  Parameters<typeof ConfirmDialog>[0],
  'open' | 'testId' | 'loading' | 'onCancel' | 'onConfirm'
> & {
  count: number;
  maxCount?: number;
}) {
  const overLimit = maxCount !== undefined && count > maxCount;

  return (
    <ConfirmDialog
      {...props}
      title="批量删除"
      description={
        <>
          <p>将删除选中的 {count} 项。删除后无法恢复。</p>
          {overLimit && (
            <p className="text-destructive">单次最多删除 {maxCount} 项，请分批操作。</p>
          )}
        </>
      }
      danger
      confirmText="批量删除"
      confirmDisabled={count === 0 || overLimit}
    />
  );
}
