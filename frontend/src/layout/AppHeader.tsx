import { useMemo, useState } from 'react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui';
import { ChevronDown, Menu, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CapabilityDef, CapabilityGroup } from '../types/api';
import { MODE_LABELS } from '../lib/constants';
import { formatNumber } from '../lib/format';
import { isCapabilityVisible, toolPath } from '../lib/capabilities';
import { useAuth } from '../context/AuthContext';
import { useCredits } from '../context/CreditsContext';
import { useUploadLimits } from '../context/UploadLimitsContext';
import { useHeaderElevated } from './hooks';
import { CapabilityIcon } from './SideRail';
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
  AH_MODE_TAG,
  AH_QUOTA,
  AH_QUOTA_LABEL,
  AH_QUOTA_NUM,
  AH_TOPNAV,
  AH_TOPNAV_DROPDOWN,
  AH_TOPNAV_ITEM,
  AH_TOPNAV_ITEM_ROW,
  AH_GUEST_LOGIN,
} from './appHeaderClasses';

interface Props {
  groups: CapabilityGroup[];
  items: CapabilityDef[];
  mobileNavOpen: boolean;
  onOpenMobileNav: () => void;
}

/**
 * 顶部导航。
 *
 * 品牌区、能力分组下拉、余额与账户动作区；≤900px 只留品牌、账户与汉堡按钮，
 * 汉堡按钮唤起 `AppSidebar` 的移动抽屉。滚动阴影由 `useHeaderElevated` 托管。
 */
export function AppHeader({ groups, items, mobileNavOpen, onOpenMobileNav }: Props) {
  const { token, openLogin } = useAuth();
  const { balance } = useCredits();
  const { brand } = useUploadLimits();
  const [navOpen, setNavOpen] = useState<string | null>(null);
  const headerElevated = useHeaderElevated();

  // 下架/规划中的能力不进顶导；分组随之收敛，避免出现空下拉。
  const visibleItems = useMemo(() => items.filter(isCapabilityVisible), [items]);
  const topGroups = useMemo(
    () => groups.filter((g) => visibleItems.some((c) => c.group === g.id)),
    [groups, visibleItems],
  );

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

      <nav className={AH_TOPNAV} data-testid="app-topnav">
        <Link to="/" className={AH_TOPNAV_ITEM}>
          首页
        </Link>
        {topGroups.map((g) => (
          <DropdownMenu
            key={g.id}
            open={navOpen === g.id}
            onOpenChange={(v) => setNavOpen(v ? g.id : null)}
          >
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className={AH_TOPNAV_ITEM}>
                {<ChevronDown size={14} />}
                {g.name}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className={AH_TOPNAV_DROPDOWN}>
              <DropdownMenuGroup>
                {visibleItems
                  .filter((c) => c.group === g.id)
                  .map((c) => (
                    <DropdownMenuItem key={c.id} disabled={c.mode === 'planned'} asChild>
                      <Link to={toolPath(c.id)} className={AH_TOPNAV_ITEM_ROW}>
                        <CapabilityIcon id={c.id} size={20} />
                        {c.name}
                        {c.mode === 'planned' && (
                          <span className={AH_MODE_TAG}>{MODE_LABELS.planned}</span>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ))}
        <Link to="/works" className={AH_TOPNAV_ITEM}>
          我的作品
        </Link>
        <Link to="/packages" className={AH_TOPNAV_ITEM}>
          购买套餐
        </Link>
        <Link to="/invitations" className={AH_TOPNAV_ITEM}>
          邀请奖励与签到
        </Link>
        <Link to="/tickets?type=consultation&compose=1" className={AH_TOPNAV_ITEM}>
          联系客服
        </Link>
        {/* 数据中心只在侧栏，顶导不重复入口 */}
      </nav>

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
