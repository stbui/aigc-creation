import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  CreditCard,
  Gift,
  Home,
  Images,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageCircle,
} from 'lucide-react';

import { NAV_ICONS } from './constants';
import { useAuth, useCapabilities } from './hooks';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { isCapabilityVisible, toolPath } from './utils';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  ProtectedLink,
} from './components';

const MOBILE_ITEM =
  'h-9 w-full justify-start gap-2 rounded-[9px] px-2 text-xs font-normal text-foreground hover:bg-brand-bg hover:text-brand';

/**
 * 营销首页顶部导航。
 *
 * 2026-11-21 组件层重构：能力分组下拉换成 shadcn `DropdownMenu`（与
 * `layout/AppHeader` 同一交互语法，点击展开、方向键可走），≤900px 的
 * 手写 scrim + 滑入面板换成 shadcn `Sheet`。顶栏本身仍是 64px 三段网格
 * （品牌 266 / 导航自适应 / 右侧动作），≤900px 收成「品牌 + 汉堡」。
 */
export function LandingHeader() {
  const { data } = useCapabilities();
  const { token } = useAuth();
  const { brand } = useUploadLimits();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = (data?.items ?? []).filter(isCapabilityVisible);
  const navGroups = (data?.groups ?? []).filter((g) => navItems.some((i) => i.group === g.id));

  // 视口回到桌面宽度时收起抽屉：抽屉是移动端独占，留着一个遮罩层没有意义
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="landing-header">
      <Link
        to="/"
        className="landing-brand flex items-center gap-2.5 no-underline"
      >
        <img
          src={brand.logoUrl ?? '/brand/huojue-mark.svg'}
          alt={brand.name}
          className="landing-brand-mark block size-9 max-[900px]:size-8"
        />
        <span className="text-base font-bold whitespace-nowrap max-[900px]:text-sm">
          {brand.name}
        </span>
      </Link>

      <nav className="landing-nav">
        <Button asChild variant="ghost" className="landing-nav-link" data-active="true">
          <Link to="/">首页</Link>
        </Button>
        {navGroups.map((group) => (
          <DropdownMenu key={group.id}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="landing-nav-link">
                {group.name}
                <ChevronDown aria-hidden className="size-[13px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-[190px] rounded-xl p-2">
              <DropdownMenuGroup>
                {navItems
                  .filter((item) => item.group === group.id)
                  .map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      asChild
                      className="group h-9 gap-2.5 rounded-[9px] px-3 text-[13px] font-semibold text-muted-foreground"
                    >
                      <ProtectedLink to={toolPath(item.id)} title={item.summary}>
                        {NAV_ICONS[item.id] && (
                          <img
                            src={NAV_ICONS[item.id]}
                            alt=""
                            aria-hidden
                            loading="lazy"
                            className="size-5 shrink-0 object-contain opacity-65 grayscale transition-[filter,opacity] group-data-[highlighted]:opacity-100 group-data-[highlighted]:grayscale-0"
                          />
                        )}
                        {item.name}
                      </ProtectedLink>
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ))}
        <Button asChild variant="ghost" className="landing-nav-link">
          <ProtectedLink to="/workbench">工作台</ProtectedLink>
        </Button>
      </nav>

      <div className="landing-header-actions flex items-center gap-3 max-[900px]:hidden">
        <Button asChild variant="ghost" className="landing-nav-link">
          <ProtectedLink to="/works">我的作品</ProtectedLink>
        </Button>
        <Button asChild variant="ghost" className="landing-nav-link">
          <ProtectedLink to="/stats">数据中心</ProtectedLink>
        </Button>
        <Button asChild variant="ghost" className="landing-header-action">
          <Link to={token ? '/workbench' : '/login'}>{token ? '进入工作台' : '登录/注册'}</Link>
        </Button>
      </div>

      {/* 汉堡必须是 header 的直系子元素：放进右侧动作区会随该列在 ≤900px 一起隐藏 */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="hidden size-8 text-foreground max-[900px]:inline-flex"
        aria-label={menuOpen ? '关闭导航菜单' : '打开导航菜单'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((value) => !value)}
      >
        <Menu aria-hidden />
      </Button>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="right"
          className="w-[min(320px,calc(100vw-24px))] gap-0 p-0 sm:max-w-[320px]"
        >
          <SheetHeader className="border-b border-border px-4 py-3">
            <SheetTitle className="text-sm">导航菜单</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            <nav aria-label="移动端导航" className="grid gap-2.5">
              <MobileSection title="快捷入口">
                <MobileLink to="/" icon={<Home size={18} aria-hidden />} onNavigate={closeMenu}>
                  首页
                </MobileLink>
                <MobileLink
                  to="/workbench"
                  icon={<LayoutDashboard size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  工作台
                </MobileLink>
                <MobileLink
                  to="/works"
                  icon={<Images size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  我的作品
                </MobileLink>
              </MobileSection>

              {navGroups.map((group) => (
                <MobileSection key={group.id} title={group.name}>
                  {navItems
                    .filter((item) => item.group === group.id)
                    .map((item) => (
                      <MobileLink
                        key={item.id}
                        to={toolPath(item.id)}
                        icon={
                          NAV_ICONS[item.id] ? (
                            <img src={NAV_ICONS[item.id]} alt="" aria-hidden loading="lazy" />
                          ) : null
                        }
                        onNavigate={closeMenu}
                      >
                        {item.name}
                      </MobileLink>
                    ))}
                </MobileSection>
              ))}

              <MobileSection title="账户服务">
                <MobileLink
                  to="/packages"
                  icon={<CreditCard size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  购买套餐
                </MobileLink>
                <MobileLink
                  to="/invitations"
                  icon={<Gift size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  邀请好友
                </MobileLink>
                <MobileLink
                  to="/help-center"
                  icon={<MessageCircle size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  帮助中心
                </MobileLink>
                <MobileLink
                  to={token ? '/workbench' : '/login'}
                  icon={<LogIn size={18} aria-hidden />}
                  onNavigate={closeMenu}
                >
                  {token ? '进入工作台' : '登录/注册'}
                </MobileLink>
              </MobileSection>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}

/** 抽屉内的一组入口：标题 + 两列网格，组间用分隔线断开 */
function MobileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-1 border-b border-border pb-2.5 last:border-b-0">
      <span className="mx-1 text-xs font-bold tracking-[0.04em] text-muted-foreground">
        {title}
      </span>
      <div className="grid grid-cols-2 gap-x-1.5 gap-y-1">{children}</div>
    </section>
  );
}

/** 抽屉入口：图标 + 单行省略文案，点击后关闭抽屉 */
function MobileLink({
  to,
  icon,
  children,
  onNavigate,
}: {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  onNavigate: () => void;
}) {
  return (
    <Button asChild variant="ghost" className={MOBILE_ITEM} onClick={onNavigate}>
      <ProtectedLink to={to}>
        {icon && (
          <span className="grid size-[18px] shrink-0 place-items-center [&_img]:size-[18px] [&_img]:object-contain [&_svg]:size-[18px]">
            {icon}
          </span>
        )}
        <span className="min-w-0 truncate text-left">{children}</span>
      </ProtectedLink>
    </Button>
  );
}
