import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../ui';
import { Link, useLocation } from 'react-router-dom';
import type { NavCategory } from './studioNav';
import { SideRail } from './SideRail';
import { SB_MOBILE_DRAWER, SB_MOBILE_LINKS, SB_SIDER_WRAP } from './appSidebarClasses';

interface Props {
  categories: NavCategory[];
  activeCategory: NavCategory;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/**
 * 左侧导航栏。
 *
 * 桌面端为 sticky 侧栏；≤900px 侧栏隐藏，由顶栏汉堡按钮打开抽屉，
 * 抽屉内补齐顶导隐藏后的高频入口，点击任一入口即关闭。
 */
export function AppSidebar({ categories, activeCategory, mobileOpen, onCloseMobile }: Props) {
  const activePath = useLocation().pathname;

  return (
    <>
      {/* 宽度由 CSS 管理，桌面侧栏与移动抽屉不共享尺寸。 */}
      <div className={SB_SIDER_WRAP} data-testid="app-sider-wrap">
        <SideRail key={activeCategory.id} categories={[activeCategory]} activePath={activePath} />
      </div>

      <Sheet open={mobileOpen} onOpenChange={(next) => !next && onCloseMobile()}>
        <SheetContent
          side="left"
          className={SB_MOBILE_DRAWER}
          showCloseButton={false}
        >
          <SheetHeader>
            <SheetTitle>导航菜单</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <nav className={SB_MOBILE_LINKS} aria-label="快捷导航">
              <Link to="/" onClick={onCloseMobile}>
                首页
              </Link>
              <Link to="/packages" onClick={onCloseMobile}>
                购买套餐
              </Link>
              <Link to="/invitations" onClick={onCloseMobile}>
                邀请奖励与签到
              </Link>
            </nav>
            <SideRail
              categories={categories}
              activePath={activePath}
              onNavigate={onCloseMobile}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
