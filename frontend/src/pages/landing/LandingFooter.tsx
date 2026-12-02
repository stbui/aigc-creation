import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { A } from './constants';

export function LandingFooter({ canUse }: { canUse: (capability: string) => boolean }) {
  return <footer className="landing-footer"><div className="landing-shell"><div className="landing-footer-grid">
    <div className="landing-footer-brand"><strong>货觉AI · 电商视觉创作平台</strong><p>商品图、详情页、营销视觉，一站生成。</p><div className="landing-footer-logos">{[
      { src: `${A}/logos/t_y01.png`, w: 190 }, { src: `${A}/logos/t_y02.png`, w: 160 }, { src: `${A}/logos/t_y03.png`, w: 93 },
    ].map((logo) => <img key={logo.src} src={logo.src} alt="客户 logo" width={logo.w} height="40" loading="lazy" />)}</div></div>
    <FooterColumn title="创作">{canUse('main_image') && <FooterLink to="/product-kit">商品主图</FooterLink>}{canUse('hot_remake') && <FooterLink to="/viral-clone">爆款复刻</FooterLink>}<FooterLink to="/workbench">全部工具</FooterLink></FooterColumn>
    <FooterColumn title="账户"><FooterLink to="/packages">积分套餐</FooterLink><FooterLink to="/credits">积分明细</FooterLink><FooterLink to="/works">我的作品</FooterLink></FooterColumn>
    <FooterColumn title="支持"><FooterLink to="/tickets?type=consultation&compose=1">帮助中心</FooterLink><FooterLink to="/tickets?type=complaint&compose=1">投诉举报</FooterLink></FooterColumn>
  </div><p className="landing-footer-copy">© 2026 货觉AI · 案例素材版权归各自权利人所有。</p></div></footer>;
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) { return <div className="landing-footer-column"><h3>{title}</h3>{children}</div>; }
function FooterLink({ to, children }: { to: string; children: ReactNode }) { return <Link className="landing-footer-link" to={to}>{children}</Link>; }
