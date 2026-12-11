import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, CalendarDays, Gem, Map, MessageCircle, Shield } from 'lucide-react';

import { A, type ToolEntry } from './constants';
import { useAuth } from './hooks';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { cn, ProtectedLink } from './components';
import { HeroFigure } from './HeroFigure';

interface LandingHeroProps {
  toolEntries: ToolEntry[];
  questTargets: Record<'clean' | 'scene' | 'detail' | 'publish', string>;
}

type PortalTarget = keyof LandingHeroProps['questTargets'];

/** 四扇门：画面取自站内真实案例，顺序即推荐顺序。 */
const PORTALS: Array<{ id: string; label: string; hint: string; art: string; target: PortalTarget }> = [
  { id: 'scene', label: '商品主图', hint: '白底转场景', art: 'spzt_02_1.png', target: 'scene' },
  { id: 'detail', label: '详情长图', hint: '一图贯穿到底', art: 'spxqt_02_1.png', target: 'detail' },
  { id: 'publish', label: '风格复刻', hint: '照着爆款画', art: 'bkfk_03.png', target: 'publish' },
  { id: 'clean', label: '产品精修', hint: '去灰、补光、换底', art: 'cpjx_06_1.png', target: 'clean' },
];

const ORDINALS = ['第一关', '第二关', '第三关', '第四关'];

/** 立绘下方的画轴：作品、积分与指南，都是已有页面。 */
const SCROLL_LINKS = [
  { label: '作品录', to: '/works', icon: BookOpen },
  { label: '积分记录', to: '/credits', icon: Gem },
  { label: '创作指南', to: '/help-center', icon: Map },
];

/** 右缘快捷栏：只留能真正到达的入口，不摆占位按钮。 */
const RAIL_LINKS = [
  { label: '活动', to: '/invitations', icon: CalendarDays },
  { label: '站内消息', to: '/tickets', icon: MessageCircle },
  { label: '账号与安全', to: '/account', icon: Shield },
];

/**
 * 西游画卷式首屏。
 *
 * 版面按经典国风网游登录界面组织：顶栏（徽记 / 区服 / 账号）、左侧立绘与画轴、
 * 中部标题、右侧四关入口、右缘快捷栏。画面是 public/landing/xiyou-world.svg 的
 * 原创水墨长卷，人物是 HeroFigure.tsx 的原创 SVG 立绘，入口图用站内真实案例图 ——
 * 不用外链素材，也不堆渐变光斑，避免「模板站」观感。
 */
export function LandingHero({ toolEntries, questTargets }: LandingHeroProps) {
  const { token } = useAuth();
  const { brand } = useUploadLimits();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <main className="xiyou-shell">
      <div className="xiyou-foliage" aria-hidden>
        <span className="xiyou-pine xiyou-pine--l" />
        <span className="xiyou-pine xiyou-pine--r" />
        <span className="xiyou-maple xiyou-maple--1" />
        <span className="xiyou-maple xiyou-maple--2" />
        <span className="xiyou-maple xiyou-maple--3" />
      </div>

      <header className="xiyou-topbar">
        <Link to="/" className="xiyou-brand" aria-label={brand.name}>
          <img src={brand.logoUrl ?? '/brand/huojue-mark.svg'} alt="" />
          <span><small>{brand.name}</small></span>
        </Link>
        <div className="xiyou-server"><i aria-hidden /> 真实模型出图 <small>失败原路退款</small></div>
        <div className="xiyou-account">
          <span><Gem size={13} aria-hidden /> {token ? '已入关 · 行者' : '未登录 · 访客'}</span>
          <Link to={token ? '/workbench' : '/login'} className="xiyou-btn xiyou-btn--primary">
            {token ? '进入工坊' : '登录 · 开始'}
          </Link>
        </div>
      </header>

      <aside className="xiyou-figure-stage">
        <div className="xiyou-figure-moon" aria-hidden />
        <div className="xiyou-nameplate">
          <span className="xiyou-nameplate-tag">✦ 新手 · 初入大唐</span>
          <strong>万里卷行者</strong>
          <p>一只货箱、一卷宣纸，从主图走到营销，四关皆可独自进退。</p>
          <div className="xiyou-facts">
            <span><i aria-hidden /> 真实模型逐张出图</span>
            <span><i aria-hidden /> 失败任务原路退款</span>
          </div>
          <div className="xiyou-hud">
            {SCROLL_LINKS.map(({ label, to, icon: Icon }) => (
              <ProtectedLink key={to} to={to}>
                <Icon size={13} aria-hidden /> {label}
              </ProtectedLink>
            ))}
          </div>
        </div>
        <div className="xiyou-figure-wrap">
          <HeroFigure />
        </div>
      </aside>

      <section className="xiyou-stage" aria-labelledby="landing-title">
        <div className="xiyou-title">
          <span className="xiyou-title-eyebrow">梦幻 · 商品视觉</span>
          <h1 id="landing-title">一件商品<br /><em>走完四关</em></h1>
          <p>载入商品原图，挑一扇门，逐关炼出可直接上架的主图、场景图与详情长卷。</p>
          <Link to={token ? '/workbench' : '/login'} className="xiyou-btn xiyou-btn--primary xiyou-enter">
            {token ? '进入工坊开画' : '登录 · 入关开画'}
            <ArrowUpRight size={15} aria-hidden />
          </Link>
        </div>
        <p className="xiyou-halls">
          天工坊<i aria-hidden />幻境台<i aria-hidden />千里卷<i aria-hidden />凌云阁
        </p>
      </section>

      <nav className="xiyou-doors" aria-label="四关创作入口">
        <header>
          <strong>四关入口</strong>
          <small>任选一关起笔，后续关卡可随时回来续上</small>
        </header>
        <ol>
          {PORTALS.map((portal, index) => (
            <li key={portal.id}>
              <ProtectedLink to={questTargets[portal.target]} className="xiyou-door">
                <span className="xiyou-door-art">
                  <img src={A + '/case/' + portal.art} alt="" loading="lazy" />
                  <span className="xiyou-door-no">{index + 1}</span>
                </span>
                <span className="xiyou-door-copy">
                  <small>{ORDINALS[index]}</small>
                  <strong>{portal.label}</strong>
                  <em>{portal.hint}</em>
                </span>
                <ArrowUpRight size={16} aria-hidden />
              </ProtectedLink>
            </li>
          ))}
        </ol>
      </nav>

      <footer className="xiyou-toolbar">
        <div className="xiyou-quick">
          <ProtectedLink to="/packages">积分补给</ProtectedLink>
          {toolEntries.length > 0 && (
            <button type="button" className="xiyou-quick-more" aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}>
              全部功能 <ArrowUpRight size={13} aria-hidden />
            </button>
          )}
          <ProtectedLink to="/sitemap.html">站点地图</ProtectedLink>
        </div>
        {toolEntries.length > 0 && (
          <div className={cn('xiyou-more', moreOpen && 'is-open')}>
            {toolEntries.map((entry) => (
              <ProtectedLink key={entry.to} to={entry.to}>
                <img src={'/menu/' + entry.icon + '.svg'} alt="" />
                {entry.label}
              </ProtectedLink>
            ))}
          </div>
        )}
      </footer>

      <div className="xiyou-kairo" aria-label="快捷功能">
        {RAIL_LINKS.map(({ label, to, icon: Icon }) => (
          <ProtectedLink key={to} to={to} className="xiyou-kairo-link" aria-label={label} title={label}>
            <Icon size={20} aria-hidden />
          </ProtectedLink>
        ))}
        <ProtectedLink to="/packages" className="xiyou-kairo-token" aria-label="积分补给" title="积分补给">
          <Gem size={13} aria-hidden /> 灵力
        </ProtectedLink>
      </div>
    </main>
  );
}
