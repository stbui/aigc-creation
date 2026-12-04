import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '../components/ui/sonner';

/**
 * 全局轻提示。
 *
 * 通过 Sonner 的官方状态方法统一处理位置、动画、自动消失、关闭按钮和无障碍语义。
 * 保留现有 ToastApi 形状，后台与 C 端业务调用方无需迁移。
 */
export interface ToastApi {
  success: (message: string, description?: string) => void;
  error: (message: string, description?: string) => void;
  info: (message: string, description?: string) => void;
  warning: (message: string, description?: string) => void;
  dismiss: (id: number | string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

function withDescription(message: string, description?: string) {
  return description ? { description } : undefined;
}

export function ToastProvider({ children }: { children: ReactNode; surface?: 'shell' | 'admin' }) {
  const api = useMemo<ToastApi>(
    () => ({
      success: (message, description) => toast.success(message, withDescription(message, description)),
      error: (message, description) => toast.error(message, withDescription(message, description)),
      info: (message, description) => toast.info(message, withDescription(message, description)),
      warning: (message, description) => toast.warning(message, withDescription(message, description)),
      dismiss: (id) => toast.dismiss(id),
    }),
    [],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast 必须在 ToastProvider 内使用');
  return api;
}
