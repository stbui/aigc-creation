import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useUploadLimits } from '../../context/UploadLimitsContext';

export function LandingFooter({ canUse }: { canUse: (capability: string) => boolean }) {
  const { brand } = useUploadLimits();
  return <footer className="landing-footer"><div className="landing-shell"><div className="landing-footer-grid">
    <div className="landing-footer-brand"><strong>{brand.name} · 电商视觉创作平台</strong><p>商品图、详情页、营销视觉，一站生成。</p></div>
    <FooterColumn title="创作">{canUse('main_image') && <FooterLink to="/product-kit">商品主图</FooterLink>}{canUse('hot_remake') && <FooterLink to="/viral-clone">爆款复刻</FooterLink>}<FooterLink to="/workbench">全部工具</FooterLink></FooterColumn>
    <FooterColumn title="账户"><FooterLink to="/packages">积分套餐</FooterLink><FooterLink to="/credits">积分明细</FooterLink><FooterLink to="/works">我的作品</FooterLink></FooterColumn>
    <FooterColumn title="支持"><FooterLink to="/help-center">帮助中心</FooterLink><FooterLink to="/tickets?type=complaint&compose=1">投诉举报</FooterLink></FooterColumn>
  </div><p className="landing-footer-copy">© 2026 {brand.name} · 案例素材版权归各自权利人所有。 · 湘ICP备2026060186号</p></div></footer>;
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) { return <div className="landing-footer-column"><h3>{title}</h3>{children}</div>; }
function FooterLink({ to, children }: { to: string; children: ReactNode }) { return <Link className="landing-footer-link" to={to}>{children}</Link>; }
