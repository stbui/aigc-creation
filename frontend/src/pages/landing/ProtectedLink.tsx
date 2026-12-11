import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from './hooks';

interface ProtectedLinkProps {
  to: string;
  children: ReactNode;
  className?: string;
  title?: string;
  'aria-label'?: string;
  onClick?: () => void;
}

let pendingLandingTarget: string | null = null;

/** 登录弹窗打开后链接组件可能被下拉菜单/抽屉卸载，因此目标不能存在组件 ref 里。 */
export function setPendingLandingTarget(target: string) {
  pendingLandingTarget = target;
}

export function consumePendingLandingTarget(): string | null {
  const target = pendingLandingTarget;
  pendingLandingTarget = null;
  return target;
}

/** 首页进入其他页面前统一要求登录，登录成功后继续进入原目标。 */
export function ProtectedLink({ to, children, className, title, 'aria-label': ariaLabel, onClick }: ProtectedLinkProps) {
  const { token, openLogin } = useAuth();

  return (
    <Link
      to={to}
      className={className}
      title={title}
      aria-label={ariaLabel}
      onClick={(event) => {
        onClick?.();
        if (token) return;
        event.preventDefault();
        setPendingLandingTarget(to);
        openLogin();
      }}
    >
      {children}
    </Link>
  );
}
