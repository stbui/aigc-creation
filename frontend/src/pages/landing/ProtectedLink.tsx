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

export function setPendingLandingTarget(target: string) {
  pendingLandingTarget = target;
}

export function consumePendingLandingTarget(): string | null {
  const target = pendingLandingTarget;
  pendingLandingTarget = null;
  return target;
}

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
