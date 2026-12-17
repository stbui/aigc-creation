import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Brush,
  Camera,
  ChevronUp,
  Eraser,
  Expand,
  Flame,
  Languages,
  LayoutGrid,
  LayoutPanelLeft,
  Layers,
  MessageSquarePlus,
  Palette,
  RotateCcw,
  Scissors,
  Gift,
  House,
  Package,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { NavCategory } from './studioNav';
import { cn } from '../ui';
import {
  SB_FOOTER,
  SB_FOOTER_ITEM,
  SB_ICON,
  SB_ICON_ACTIVE,
  SB_ITEM,
  SB_ITEM_ACTIVE,
  SB_LABEL,
  SB_LIST,
  SB_NAV,
  SB_SECTION,
  SB_SECTION_LABEL,
  SB_SECTION_TOGGLE,
  SB_SECTION_TOGGLE_CLOSED,
  SB_SECTIONS,
  SB_SECTIONS_HAS_MORE,
} from './appSidebarClasses';
/**
 * 侧边菜单。
 *
 * 响应式由 CSS 托管：>1366px 横排 / ≤1366px 垂直轨 / ≤900px 走抽屉。
 * 侧栏不提供 hover 提示或浮层，避免遮挡主区。
 */

/** 菜单图标本地副本，运行时不请求外部资源 */
const SIDEBAR_ICONS: Record<string, string> = {
  workbench: '/menu/m_gzt.svg',
  works: '/menu/m_wdrw.svg',
  library: '/menu/m_xck.svg',
  free_create: '/menu/m_cyst.svg',
  image_to_video: '/menu/m_cyst.svg',
  main_image: '/menu/m_spzt.svg',
  detail_image: '/menu/m_spxq.svg',
  hot_remake: '/menu/m_bkfk.svg',
  multi_fusion: '/menu/m_dtrh.svg',
  sku_image: '/menu/m_sku.svg',
  local_redraw: '/menu/m_jbch.svg',
  matting: '/menu/m_bjxc.svg',
  remove_watermark: '/menu/m_qcsy.svg',
  enhance: '/menu/m_cpjx.svg',
  image_translate: '/menu/m_tpfy.svg',
  expand: '/menu/m_znkt.svg',
  recolor: '/menu/m_sphs.svg',
  rotate: '/menu/m_jdxz.svg',
};

const ICONS: Record<string, LucideIcon> = {
  main_image: LayoutGrid,
  detail_image: LayoutPanelLeft,
  matting: Scissors,
  expand: Expand,
  rotate: RotateCcw,
  recolor: Palette,
  enhance: Sparkles,
  remove_watermark: Eraser,
  image_translate: Languages,
  hot_remake: Flame,
  local_redraw: Brush,
  multi_fusion: Layers,
  free_create: LayoutGrid,
  template: Camera,
};

export function CapabilityIcon({ id, size = 16 }: { id: string; size?: number }) {
  const Icon = ICONS[id] ?? Sparkles;
  return <Icon size={size} />;
}

interface Props {
  categories: NavCategory[];
  activePath: string;
  onNavigate?: (to: string) => void;
}

export function SideRail({ categories, activePath, onNavigate }: Props) {
  const uid = useId();
  const [closedSections, setClosedSections] = useState<Record<string, boolean>>({});
  // 长分类超出视口时，底部渐隐提示可继续滚动。
  const sectionsRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const syncSectionsOverflow = () => {
    const element = sectionsRef.current;
    if (!element) return;
    setHasMoreBelow(element.scrollHeight - element.scrollTop - element.clientHeight > 4);
  };

  useEffect(() => {
    syncSectionsOverflow();
    const element = sectionsRef.current;
    if (!element) return;
    window.addEventListener('resize', syncSectionsOverflow);
    return () => window.removeEventListener('resize', syncSectionsOverflow);
  }, [closedSections, categories]);

  const toggleSection = (id: string) => {
    setClosedSections((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  const dataCenterOpen = !closedSections.data_center;
  const singleCategory = categories.length === 1;

  return (
    <nav className={SB_NAV} aria-label="侧边导航" data-testid="app-sidebar">
      <div
        ref={sectionsRef}
        className={`${SB_SECTIONS}${hasMoreBelow ? ` ${SB_SECTIONS_HAS_MORE}` : ''}`}
        onScroll={syncSectionsOverflow}
      >
        <section className={SB_SECTION} data-open="true">
          <div className={SB_LIST} data-testid="app-sidebar-list">
            <SideMenuItem
              to="/workbench"
              label="工作台"
              iconSrc={SIDEBAR_ICONS.workbench}
              active={activePath === '/workbench'}
              onNavigate={onNavigate}
            />
            <SideMenuItem
              to="/works"
              label="我的作品"
              iconSrc={SIDEBAR_ICONS.works}
              active={activePath.startsWith('/works')}
              onNavigate={onNavigate}
            />
          </div>
        </section>

        {categories.map((group) => {
          const open = singleCategory || !closedSections[group.id];
          const panelId = `${uid}-app-sidebar-section-${group.id}`;
          return (
            <section key={group.id} className={SB_SECTION} data-open={open}>
              {singleCategory ? (
                <h2 className="flex h-6 items-center px-1 text-xs font-semibold text-[color:var(--brand)]">
                  {group.label}
                </h2>
              ) : (
                <button
                  type="button"
                  className={cn(SB_SECTION_TOGGLE, !open && SB_SECTION_TOGGLE_CLOSED)}
                  aria-expanded={open}
                  data-testid="app-sidebar-section-toggle"
                  aria-controls={panelId}
                  onClick={() => toggleSection(group.id)}
                >
                  <span className={SB_SECTION_LABEL}>{group.label}</span>
                  <ChevronUp size={14} aria-hidden="true" />
                </button>
              )}
              {open && (
                <div id={panelId} className={SB_LIST} data-testid="app-sidebar-list">
                  {group.items.length === 0 && (
                    <span className="px-1 py-2 text-xs text-[color:var(--text-muted)]">暂无可用工具</span>
                  )}
                  {group.items.map(({ id, to, label, icon: Icon }) => (
                    <SideMenuItem
                      key={to}
                      to={to}
                      label={label}
                      iconSrc={SIDEBAR_ICONS[id]}
                      icon={Icon ? <Icon size={20} /> : <CapabilityIcon id={id} size={20} />}
                      active={activePath === to}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <section className={SB_SECTION} data-open={dataCenterOpen ? 'true' : 'false'}>
          {/* 数据看板是本地真实 IA 增强；素材库保持线上实拍命名与顺序。 */}
          <button
            type="button"
            className={`${SB_SECTION_TOGGLE}${dataCenterOpen ? '' : ` ${SB_SECTION_TOGGLE_CLOSED}`}`}
            aria-expanded={dataCenterOpen}
            data-testid="app-sidebar-section-toggle"
            aria-controls={`${uid}-app-sidebar-section-data-center`}
            onClick={() => toggleSection('data_center')}
          >
            <span className={SB_SECTION_LABEL}>数据中心</span>
            <ChevronUp size={14} aria-hidden="true" />
          </button>
          {dataCenterOpen && (
            <div
              id={`${uid}-app-sidebar-section-data-center`}
              className={SB_LIST}
              data-testid="app-sidebar-list"
            >
              <SideMenuItem
                to="/stats"
                label="数据看板"
                icon={<BarChart3 size={20} />}
                active={activePath.startsWith('/stats')}
                onNavigate={onNavigate}
              />
              <SideMenuItem
                to="/library"
                label="素材库"
                iconSrc={SIDEBAR_ICONS.library}
                active={
                  activePath.startsWith('/library') || activePath.startsWith('/asset-library')
                }
                onNavigate={onNavigate}
              />
            </div>
          )}
        </section>
        {singleCategory && (
          <div className={SB_LIST}>
            <SideMenuItem to="/" label="首页" icon={<House size={20} />} active={activePath === '/'} />
            <SideMenuItem to="/packages" label="购买套餐" icon={<Package size={20} />} active={activePath === '/packages'} />
            <SideMenuItem to="/invitations" label="邀请奖励与签到" icon={<Gift size={20} />} active={activePath === '/invitations'} />
          </div>
        )}
      </div>

      <div className={SB_FOOTER}>
        <Link
          to="/tickets?type=other&compose=1&subject=%E4%BA%A7%E5%93%81%E5%BB%BA%E8%AE%AE"
          className={`${SB_FOOTER_ITEM}`} data-testid="app-sidebar-suggestion"
          onClick={() =>
            onNavigate?.(
              '/tickets?type=other&compose=1&subject=%E4%BA%A7%E5%93%81%E5%BB%BA%E8%AE%AE',
            )
          }
        >
          <span className={SB_ICON} aria-hidden="true">
            <MessageSquarePlus size={19} />
          </span>
          <span>产品建议</span>
        </Link>
        <Link
          to="/tickets?type=consultation&compose=1"
          className={`${SB_FOOTER_ITEM}`} data-testid="app-sidebar-service"
          onClick={() => onNavigate?.('/tickets?type=consultation&compose=1')}
        >
          <span className="app-sidebar-icon" aria-hidden="true">
            <img src="/menu/m_kf.svg" alt="" />
          </span>
          <span>联系客服</span>
        </Link>
      </div>
    </nav>
  );
}

function SideMenuItem({
  to,
  label,
  icon,
  iconSrc,
  active,
  onNavigate,
}: {
  to: string;
  label: string;
  icon?: ReactNode;
  iconSrc?: string;
  active: boolean;
  onNavigate?: (to: string) => void;
}) {
  const glyph = iconSrc ? <img src={iconSrc} alt="" /> : icon;
  const body = (
    <>
      <span
        className={`${SB_ICON}${active ? ` ${SB_ICON_ACTIVE}` : ''}`}
        aria-hidden="true"
        data-testid="app-sidebar-icon"
      >
        {glyph}
      </span>
      <span className={SB_LABEL} data-testid="app-sidebar-label">{label}</span>
    </>
  );

  return (
    <Link
      to={to}
      onClick={() => onNavigate?.(to)}
      className={cn(SB_ITEM, active && SB_ITEM_ACTIVE)}
      aria-current={active ? 'page' : undefined}
      data-testid="app-sidebar-item"
    >
      {body}
    </Link>
  );
}
