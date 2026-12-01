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

/**
 * 高危动作确认：组合 shadcn `AlertDialog` 与 `Alert` 原子件，不追加任何视觉覆盖。
 *
 * 交互契约：取消只回调一次；`loading` 期间不响应遮罩 / Esc 关闭；确认按钮不自动
 * 收起弹框，请求结束后由父级关闭，避免加载态闪退。
 */
export function ConfirmAlert({
  testId,
  title,
  description,
  body,
  confirmText = '确认',
  danger = false,
  loading = false,
  confirmDisabled = false,
  onCancel,
  onConfirm,
}: {
  testId: string;
  title: ReactNode;
  description?: ReactNode;
  body?: ReactNode;
  confirmText?: string;
  danger?: boolean;
  loading?: boolean;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent
        data-testid={testId}
        className="min-w-0 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border-border p-5 shadow-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          // Radix 的 auto-focus 事件按原生 Event 类型化：currentTarget 可空、
          // 且是 EventTarget，需要先收窄到 HTMLElement 再查取消按钮。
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

        {body && (
          <Alert className="min-w-0 max-w-full border-border-row bg-surface-hover px-3 py-2.5">
            <AlertTitle className="text-[12.5px] leading-5 text-foreground">影响范围</AlertTitle>
            <AlertDescription className="min-w-0 max-w-full break-words text-[13px] leading-5 [overflow-wrap:anywhere]">
              {body}
            </AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter className="min-w-0">
          <AlertDialogCancel data-confirm-cancel disabled={loading}>
            取消
          </AlertDialogCancel>
          <AlertDialogAction
            variant={danger ? 'destructive' : 'default'}
            disabled={loading || confirmDisabled}
            onClick={(event) => {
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
