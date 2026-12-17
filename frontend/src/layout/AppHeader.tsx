import { Menu, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatNumber } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCredits } from '../context/CreditsContext';
import { useUploadLimits } from '../context/UploadLimitsContext';
import { useHeaderElevated } from './hooks';
import { CategoryNav, type CategoryNavProps } from './CategoryNav';
import { NotificationBell } from './NotificationBell';
import { UserAccountMenu } from './UserAccountMenu';
import {
  AH_BRAND,
  AH_BRAND_MARK,
  AH_BRAND_MARK_IMG,
  AH_BRAND_TEXT,
  AH_HEADER,
  AH_HEADER_ACTION,
  AH_HEADER_DIVIDER,
  AH_HEADER_RIGHT,
  AH_HEADER_SCROLLED,
  AH_MOBILE_TOGGLE,
  AH_QUOTA,
  AH_QUOTA_LABEL,
  AH_QUOTA_NUM,
  AH_GUEST_LOGIN,
} from './appHeaderClasses';

interface Props extends CategoryNavProps {
  mobileNavOpen: boolean;
  onOpenMobileNav: () => void;
}

/**
 * 顶部导航。
 *
 * 品牌区、创作分类预览、余额与账户动作区；≤900px 只留品牌、账户与汉堡按钮，
 * 汉堡按钮唤起 `AppSidebar` 的移动抽屉。滚动阴影由 `useHeaderElevated` 托管。
 */
export function AppHeader({ mobileNavOpen, onOpenMobileNav, ...nav }: Props) {
  const { token, openLogin } = useAuth();
  const { balance } = useCredits();
  const { brand } = useUploadLimits();
  const headerElevated = useHeaderElevated();

  return (
    <header
      className={`${AH_HEADER}${headerElevated ? ` ${AH_HEADER_SCROLLED}` : ''}`}
      data-testid="app-header"
    >
      <Link to="/workbench" className={AH_BRAND}>
        <span className={AH_BRAND_MARK}>
          <img src={brand.logoUrl ?? '/brand/huojue-mark.svg'} alt={brand.name} className={AH_BRAND_MARK_IMG} />
        </span>
        <span className={AH_BRAND_TEXT}>{brand.name}</span>
      </Link>

      <CategoryNav {...nav} />

      <div className={AH_HEADER_RIGHT}>
        {/* 顶导余额：未登录不显示，避免展示假的 0 */}
        {/* 消息铃铛: 未登录时组件自身返回 null */}
        <NotificationBell />
        {token && (
          <Link
            to="/credits"
            className={AH_QUOTA}
            title="查看积分明细"
            aria-label={balance ? `积分余额 ${balance.balance}，查看积分明细` : '查看积分明细'}
          >
            <Wallet size={14} aria-hidden="true" />
            <span className={AH_QUOTA_NUM}>
              {formatNumber(balance?.balance)}
            </span>
            <span className={AH_QUOTA_LABEL}>积分</span>
          </Link>
        )}
        {token && <span className={AH_HEADER_DIVIDER} aria-hidden="true" />}
        {token ? (
          <UserAccountMenu />
        ) : (
          /* 未登录：唤起登录弹窗 */
          <button type="button" className={`${AH_HEADER_ACTION} ${AH_GUEST_LOGIN}`} data-testid="app-guest-login" onClick={openLogin}>
            登录/注册
          </button>
        )}
        <button
          type="button"
          className={AH_MOBILE_TOGGLE}
          aria-label="打开导航菜单"
          aria-expanded={mobileNavOpen}
          onClick={onOpenMobileNav}
        >
          <Menu size={20} />
        </button>
      </div>
    </header>
  );
}
