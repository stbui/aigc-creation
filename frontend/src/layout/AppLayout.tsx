import './AppLayout.css';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { buildNavCategories, type NavCategoryId } from './studioNav';
import type { CapabilityDef, CapabilityGroup } from '../types/api';
import { useMobileNav } from './hooks';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';

interface Props {
  groups: CapabilityGroup[];
  items: CapabilityDef[];
  children: ReactNode;
}

/**
 * C 端应用外壳。
 *
 * 只负责组合：顶部导航（`AppHeader`）/ 左侧导航（`AppSidebar`）/ 主内容区。
 * 移动抽屉的开关状态由 `useMobileNav` 托管，顶栏负责唤起、侧栏负责关闭。
 */
export function AppLayout({ groups, items, children }: Props) {
  const { mobileOpen, openMobileNav, closeMobileNav } = useMobileNav();

  const { pathname } = useLocation();
  const categories = useMemo(() => buildNavCategories(items, groups), [items, groups]);
  const [selected, setSelected] = useState<NavCategoryId>();
  const routeCategory = categories.find((group) => group.items.some((item) => item.to === pathname));
  const activeCategory = categories.find((group) => group.id === selected)
    ?? routeCategory ?? categories.find((group) => group.items.length > 0) ?? categories[0];

  // 点击分类只切换侧栏；进入工具、前进或后退后，重新按路由定位。
  useEffect(() => setSelected(undefined), [pathname]);
  return (
    <div className="app-layout">
      <a className="skip-to-content" href="#main-content">
        跳到主要内容
      </a>
      <AppHeader
        categories={categories}
        activeCategory={activeCategory.id}
        onSelectCategory={setSelected}
        mobileNavOpen={mobileOpen}
        onOpenMobileNav={openMobileNav}
      />

      <div className="app-body">
        <AppSidebar
          categories={categories}
          activeCategory={activeCategory}
          mobileOpen={mobileOpen}
          onCloseMobile={closeMobileNav}
        />
        <main className="app-content" id="main-content" data-route-stage tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
