import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '../components/ui/sonner';

/** Project toast API backed by the standard shadcn Sonner wrapper. */

export interface ToastApi {
  success: (message: string, description?: string) => void;
  error: (message: string, description?: string) => void;
  info: (message: string, description?: string) => void;
  warning: (message: string, description?: string) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({
  children,
  surface: _surface = 'shell',
}: {
  children: ReactNode;
  /** 保留旧参数，视觉与定位统一交由项目 Sonner 封装。 */
  surface?: 'shell' | 'admin';
}) {
  const seq = useMemo(() => ({ current: 0 }), []);

  const dismiss = (id: number) => toast.dismiss(id);
  const push = (tone: 'success' | 'error' | 'info' | 'warning', message: string, description?: string) => {
    const id = ++seq.current;
    toast[tone](message, {
      id,
      description,
      duration: tone === 'error' ? 6000 : tone === 'warning' ? 5000 : 4000,
      closeButton: true,
    });
  };

  const api = useMemo<ToastApi>(
    () => ({
      success: (message, description) => push('success', message, description),
      error: (message, description) => push('error', message, description),
      info: (message, description) => push('info', message, description),
      warning: (message, description) => push('warning', message, description),
      dismiss,
    }),
    [],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Toaster position="bottom-right" visibleToasts={4} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast 必须在 ToastProvider 内使用');
  return api;
}
