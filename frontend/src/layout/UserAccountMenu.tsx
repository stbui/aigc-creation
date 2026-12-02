import { useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Coins,
  Gem,
  Images,
  LifeBuoy,
  LogOut,
  Receipt,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';
import { useAuth } from '../context/AuthContext';
import { useCredits } from '../context/CreditsContext';
import { useAccountMembership } from './hooks';
import { AH_HEADER_ACTION } from './appHeaderClasses';
import {
  UA_BALANCE,
  UA_CHEVRON,
  UA_DROPDOWN,
  UA_EMAIL,
  UA_IDENTITY,
  UA_LINK_COPY,
  UA_LINK_ICON,
  UA_MENU_AVATAR,
  UA_MENU_HEAD,
  UA_PACKAGE,
  UA_PACKAGE_ACTION,
  UA_PACKAGE_COPY,
  UA_PACKAGE_ICON,
  UA_PACKAGE_MAIN,
  UA_PACKAGE_META,
  UA_PACKAGE_NOTE,
  UA_PLAN_STATE,
  UA_PLAN_STATE_ACTIVE,
  UA_TRIGGER,
  UA_TRIGGER_AVATAR,
  UA_TRIGGER_OPEN,
  UA_USER_COPY,
} from './userAccountMenuClasses';
import { formatLongDate, formatNumber } from '../lib/format';
import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui';

function formatExpiry(iso: string | null | undefined): string {
  if (!iso) return '长期有效';
  return formatLongDate(iso, '待确认');
}

function menuLabel(title: string, hint: string): ReactNode {
  return (
    <span className={UA_LINK_COPY}>
      <strong>{title}</strong>
      <small>{hint}</small>
    </span>
  );
}

function linkIcon(children: ReactNode): ReactNode {
  return <span className={UA_LINK_ICON}>{children}</span>;
}

export function UserAccountMenu() {
  const navigate = useNavigate();
  const { email, logout } = useAuth();
  const { balance } = useCredits();
  const { me, loading: adminLoading } = useAdmin();
  const [open, setOpen] = useState(false);
  const {
    membership,
    loading: membershipLoading,
    failed: membershipFailed,
    reload: reloadMembership,
  } = useAccountMembership();

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void reloadMembership();
  };

  const isAdminRole = !adminLoading && me !== null;
  const isMember = membership?.isMember === true;
  const planName = membershipLoading && !membership
    ? '正在加载套餐信息'
    : membershipFailed && !membership
      ? '暂时无法获取套餐信息'
      : membership?.planName || '普通用户';
  const planState = membershipLoading && !membership
    ? '加载中'
    : membershipFailed && !membership
      ? '暂不可用'
      : isMember
        ? '生效中'
        : '未开通';
  const expiry = membershipLoading && !membership
    ? '加载中'
    : membershipFailed && !membership
      ? '暂不可用'
      : isMember
        ? formatExpiry(membership?.expiresAt)
        : '尚未开通';
  const monthlyCredits = membershipLoading && !membership
    ? '加载中'
    : membershipFailed && !membership
      ? '暂不可用'
      : isMember && membership?.monthlyCredits
        ? `${formatNumber(membership.monthlyCredits)} 积分`
        : isMember
          ? '本月暂无赠送积分'
          : '未开通';
  const accountName = email?.split('@')[0] || '用户';

  return (
    <DropdownMenu
      open={open}
      onOpenChange={handleOpenChange}
      modal={false}
    >
      <DropdownMenuTrigger asChild>
        <button
          className={`${AH_HEADER_ACTION} group ${UA_TRIGGER}${open ? ` ${UA_TRIGGER_OPEN}` : ''}`}
          type="button"
          data-testid="account-menu-trigger"
          aria-label="打开账户菜单"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <Avatar className={`${UA_TRIGGER_AVATAR} size-7`}>
            <AvatarFallback className={UA_TRIGGER_AVATAR}>
              {(email ?? 'U').charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className={UA_EMAIL} title={email ?? ''}>
            {email}
          </span>
          <ChevronDown size={14} className={UA_CHEVRON} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={UA_DROPDOWN} data-testid="account-menu-dropdown">
        <DropdownMenuGroup>
          <div className={UA_MENU_HEAD}>
            <div className={UA_IDENTITY}>
              <Avatar className={`${UA_MENU_AVATAR} size-[42px]`}>
                <AvatarFallback className={UA_MENU_AVATAR}>
                  {(email ?? 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className={UA_USER_COPY}>
                <strong>你好，{accountName}</strong>
                <span title={email ?? ''}>{email}</span>
              </div>
              <div className={UA_BALANCE}>
                <span>积分余额</span>
                <strong>{formatNumber(balance?.balance)}</strong>
              </div>
            </div>

            <div className={UA_PACKAGE}>
              <div className={UA_PACKAGE_MAIN}>
                <span className={UA_PACKAGE_ICON}>
                  <Gem size={17} aria-hidden="true" />
                </span>
                <div className={UA_PACKAGE_COPY}>
                  <span>当前套餐</span>
                  <strong>{planName}</strong>
                </div>
                <span className={`${UA_PLAN_STATE}${isMember ? ` ${UA_PLAN_STATE_ACTIVE}` : ''}`}>
                  {planState}
                </span>
              </div>

              <div className={UA_PACKAGE_META}>
                <span>
                  <CalendarDays size={14} aria-hidden="true" />
                  到期时间
                  <strong>{expiry}</strong>
                </span>
                <span>
                  <Coins size={14} aria-hidden="true" />
                  每月赠送积分
                  <strong>{monthlyCredits}</strong>
                </span>
              </div>

              {isMember && membership?.cancelAtPeriodEnd && (
                <p className={UA_PACKAGE_NOTE}>已取消自动续费，当前权益可使用至到期日</p>
              )}

              <Link className={UA_PACKAGE_ACTION} to="/packages">
                {isMember ? '续费或升级套餐' : '选购套餐'}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <DropdownMenuItem asChild>
            <Link to="/account">
              {linkIcon(<Settings size={16} />)}
              {menuLabel('账户设置', '资料、安全与通知偏好')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/works">
              {linkIcon(<Images size={16} />)}
              {menuLabel('我的作品', '查看全部创作结果')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/orders">
              {linkIcon(<Receipt size={16} />)}
              {menuLabel('我的订单', '订单、支付与发票')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/credits">
              {linkIcon(<Wallet size={16} />)}
              {menuLabel('积分明细', '余额、充值与消费记录')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/tickets">
              {linkIcon(<LifeBuoy size={16} />)}
              {menuLabel('我的工单', '问题反馈与客服回复')}
            </Link>
          </DropdownMenuItem>
          {isAdminRole && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/admin">
                  {linkIcon(<ShieldCheck size={16} />)}
                  {menuLabel('进入运营后台', '管理平台与运营内容')}
                </Link>
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              logout();
              navigate('/login');
            }}
          >
            {linkIcon(<LogOut size={16} />)}
            {menuLabel('退出登录', '安全退出当前账户')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
