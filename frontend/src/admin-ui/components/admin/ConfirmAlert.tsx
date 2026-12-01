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
import { Alert, AlertDescription } from '../ui/alert';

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
        className="max-h-[calc(100vh-2rem)] overflow-y-auto"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          // Radix 的 auto-focus 事件按原生 Event 类型化：currentTarget 可空、
          // 且是 EventTarget，需要先收窄到 HTMLElement 再查取消按钮。
          (event.currentTarget as HTMLElement | null)
            ?.querySelector<HTMLElement>('[data-confirm-cancel]')
            ?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription asChild>
              <div>{description}</div>
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>

        {body && (
          <Alert>
            <AlertDescription>{body}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel data-confirm-cancel disabled={loading}>
            取消
          </AlertDialogCancel>
          <AlertDialogAction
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
