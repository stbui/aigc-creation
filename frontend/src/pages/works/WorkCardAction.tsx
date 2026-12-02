import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { WK_ACTION, WK_ACTION_DANGER } from './worksClasses';

/**
 * 作品卡浮层里的一个操作原子。
 *
 * 浮层整体是 `<span>`（卡片里不能嵌 `<button>` 包住媒体），单点动作使用原生
 * `<button>`，路由动作使用 `<Link>`；两者都保留正确的键盘与读屏语义。
 *
 * 目标本身是路由时传 `to`，渲染成 `<Link>` 保留链接语义（右键、新标签页、
 * 读屏角色）；视觉仍由 `.my-work-action` 统一。
 */
export interface WorkCardActionProps {
  onActivate?: () => void;
  /** 路由目标；与 `onActivate` 二选一 */
  to?: string;
  /** 删除等破坏性操作用红色 */
  danger?: boolean;
  children: ReactNode;
}

export function WorkCardAction({ onActivate, to, danger, children }: WorkCardActionProps) {
  const className = danger ? `${WK_ACTION} ${WK_ACTION_DANGER}` : WK_ACTION;

  if (to) {
    return (
      <Link className={className} to={to}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={onActivate}
    >
      {children}
    </button>
  );
}
