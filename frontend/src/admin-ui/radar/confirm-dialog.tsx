import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { cn } from '../lib/cn';
import { buttonClass } from './Button';
import { OVERLAY_BACKDROP, OVERLAY_SURFACE } from './overlayClasses';

export function ConfirmDialog({
  open,
  title,
  description,
  impact,
  danger = false,
  confirmText = '确认',
  loading = false,
  confirmDisabled = false,
  extra,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  impact?: string[];
  danger?: boolean;
  confirmText?: string;
  loading?: boolean;
  confirmDisabled?: boolean;
  extra?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const body =
    impact?.length || extra ? (
      <>
        {impact && impact.length > 0 && (
          <div
            className={cn(
              'rounded-[8px] border px-3 py-2 text-[12px] leading-5',
              danger
                ? 'border-radar-alert-border bg-radar-alert-subtle text-radar-alert'
                : 'border-radar-code-border bg-radar-code-subtle text-radar-code',
            )}
          >
            <div className="font-medium">影响范围</div>
            <ul className="mt-0.5 list-disc pl-4">
              {impact.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        {extra}
      </>
    ) : undefined;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent
        overlayClassName={OVERLAY_BACKDROP}
        data-testid="admin-confirm-action"
        style={{ maxWidth: 520 }}
        className={`radar-pop-enter max-h-[calc(100dvh-48px)] w-[calc(100%-2rem)] rounded-[12px] border border-radar-ink-200 ${OVERLAY_SURFACE}`}
      >
        <div className="px-5 py-4 text-left">
          <AlertDialogTitle className="flex items-center gap-1.5 text-[15px] font-semibold text-radar-ink-950">
            {danger && <AlertTriangle className="size-4 shrink-0 text-radar-alert" aria-hidden />}
            {title}
          </AlertDialogTitle>
          {description && (
            <AlertDialogDescription asChild>
              <div className="mt-0.5 flex flex-col gap-1 text-[12.5px] leading-5 text-radar-ink-500">
                {description}
              </div>
            </AlertDialogDescription>
          )}
        </div>

        {body && (
          <div
            data-testid="admin-confirm-action-body"
            className="flex flex-col gap-3 border-t border-radar-ink-100 bg-radar-surface-hover px-5 py-4"
          >
            {body}
          </div>
        )}

        <div className="flex shrink-0 flex-row items-center justify-end gap-2 border-t border-radar-ink-100 bg-radar-surface-hover px-5 py-3">
          <AlertDialogCancel className={buttonClass({ variant: 'secondary', size: 'sm' })} disabled={loading}>
            取消
          </AlertDialogCancel>
          <AlertDialogAction
            className={buttonClass({
              variant: danger ? 'destructive' : 'default',
              size: 'sm',
            })}
            disabled={loading || confirmDisabled}
            onClick={(event) => {
              // 请求结束后再由父级关闭，避免加载期间弹框提前消失。
              event.preventDefault();
              onConfirm();
            }}
          >
            {confirmText}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
