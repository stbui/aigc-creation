import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';

/**
 * 二次确认。
 *
 * 后台业务动作（退款 / 删除 / 重置密码 / 调整积分）先说明后果再执行。
 * 业务需要依据的动作由各自表单收集原因。
 *
 * 返回值约定：
 * - `null` → 用户取消；
 * - `''`   → 用户确认。
 *
 */
export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** 危险动作用红色主按钮 */
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<string | null>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (value: string | null) => void;
}

export function ConfirmProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [closingOptions, setClosingOptions] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (options) =>
      new Promise<string | null>((resolve) => {
        setClosingOptions(null);
        setPending({ options, resolve });
      }),
    [],
  );

  const close = useCallback(
    (value: string | null) => {
      if (!pending) return;
      setClosingOptions(pending.options);
      pending?.resolve(value);
      setPending(null);
    },
    [pending],
  );

  const submit = () => close('');
  const options = pending?.options ?? closingOptions;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) close(null);
        }}
      >
        <DialogContent
          data-testid="admin-confirm-dialog"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement | null)
              ?.querySelector<HTMLElement>('[data-confirm-cancel]')
              ?.focus();
          }}
          onAnimationEnd={(event) => {
            if (event.currentTarget.dataset.state === 'closed') {
              setClosingOptions(null);
            }
          }}
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle>{options?.title}</DialogTitle>
            {options?.description && (
              <DialogDescription>{options.description}</DialogDescription>
            )}
          </DialogHeader>

          <DialogFooter>
            <Button data-confirm-cancel variant="secondary" onClick={() => close(null)}>
              {options?.cancelText ?? '取消'}
            </Button>
            <Button variant={options?.danger ? 'destructive' : 'default'} onClick={submit}>
              {options?.confirmText ?? '确认'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm 必须在 ConfirmProvider 内使用');
  return confirm;
}

/**
 * 可选版本：不在 `ConfirmProvider` 内时返回 `null`。
 *
 * 给共享 hook 用 —— 丢弃未保存变更的确认既要服务后台页面，也不能在没挂
 * Provider 的环境里抛错（那样连「有没有改过」都问不出来，会直接白屏）。
 */
export function useOptionalConfirm(): ConfirmFn | null {
  return useContext(ConfirmContext);
}
