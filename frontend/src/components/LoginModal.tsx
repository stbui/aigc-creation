import '../styles/auth.css';
import { useCallback, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui';
import { AuthCard } from './AuthCard';
import { useLoginModalState } from '../context/AuthContext';

interface Props {
  open: boolean;
  onClose: () => void;
  /**
   * 身份版本号: 登录成功后 AuthProvider 会递增它, 弹窗据此重置内部表单态
   * (避免关掉再打开时残留上一次的注册模式与已填内容)。
   */
  authEpoch: number;
}

/**
 * 登录弹窗 —— 顶栏/首页动作唤起的遮罩弹窗, 内容复用 `/login` 同一张 AuthCard。
 *
 * 弹窗里没有分屏展示区, 卡片收成 440 单栏; 皮肤由 `auth.css` 的 `.login-modal`
 * 作用域接管, 独立页样式不受影响。
 */
export function LoginModal({ open, onClose, authEpoch }: Props) {
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      restoreFocusRef.current = document.activeElement;
    }
  }, [open]);

  const closeWithFocusRestore = useCallback(() => {
    onClose();
    window.setTimeout(() => {
      restoreFocusRef.current?.focus();
      restoreFocusRef.current = null;
    }, 0);
  }, [onClose]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeWithFocusRestore()}>
      <DialogContent
        className="login-modal gap-0 p-0 sm:max-w-[calc(100%-2rem)]"
        overlayClassName="login-modal-overlay"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">登录 / 注册</DialogTitle>
        <DialogDescription className="sr-only">登录或注册货觉AI账号。</DialogDescription>
        {/* key 绑定身份版本: 每次登录成功都重建卡片, 清空内部表单态 */}
        <AuthCard
          key={authEpoch}
          onSuccess={closeWithFocusRestore}
          onCancel={closeWithFocusRestore}
          closeOnNavigate
        />
      </DialogContent>
    </Dialog>
  );
}

/**
 * 弹窗宿主 —— 必须渲染在 `<BrowserRouter>` 之内 (见 App.tsx)。
 *
 * AuthCard 内部用 `<Link>` 跳「忘记密码」; 若宿主放在 AuthProvider 里
 * (Router 之外) 会抛 "useHref() may be used only in the context of a
 * <Router> component", 弹窗压根挂不上 —— 用户看到的是「点按钮没反应」。
 */
export function LoginModalHost() {
  const { loginOpen, closeLogin, authEpoch } = useLoginModalState();
  return <LoginModal open={loginOpen} onClose={closeLogin} authEpoch={authEpoch} />;
}
