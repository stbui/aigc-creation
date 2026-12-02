import '../styles/auth.css';
import { useCallback, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui';
import { AuthCard } from './AuthCard';
import { useAuth } from '../context/AuthContext';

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
 * 登录弹窗 —— 复刻线上实拍「顶栏登录/注册按钮 → 遮罩弹窗」的唤起方式。
 *
 * 线上实拍的遮罩是 `.auth-overlay`(暗色半透明 + 居中), 本地用 `Modal` 承载,
 * 但**内容区尺寸与 AuthCard 完全一致** (840×478), 视觉与 `/login` 独立页同源同实现。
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
        className="login-modal gap-0 p-0 sm:max-w-[920px]"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">登录 / 注册</DialogTitle>
        <DialogDescription className="sr-only">
          登录或注册货觉AI账号，支持账号、短信与扫码登录。
        </DialogDescription>
        {/* key 绑定身份版本: 每次登录成功都重建卡片, 清空内部表单态 */}
        <AuthCard
          key={authEpoch}
          onSuccess={closeWithFocusRestore}
          onCancel={closeWithFocusRestore}
          showShowcaseArt={false}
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
  const { loginOpen, closeLogin, authEpoch } = useAuth();
  return <LoginModal open={loginOpen} onClose={closeLogin} authEpoch={authEpoch} />;
}
