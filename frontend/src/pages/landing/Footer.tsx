import type { ReactNode } from 'react';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { ProtectedLink } from './components';

export function LandingFooter({ canUse }: { canUse: (capability: string) => boolean }) {
  const { brand } = useUploadLimits();
  return <footer className="landing-footer"><div className="landing-shell"><div className="landing-footer-grid">
    <div className="landing-footer-brand"><strong>{brand.name} · 个人视觉创作工具</strong><p>从商品图到详情页，一个人也能逐步完成。</p></div>
    <FooterColumn title="创作">{canUse('main_image') && <FooterLink to="/product-kit">商品主图</FooterLink>}{canUse('hot_remake') && <FooterLink to="/viral-clone">风格参考</FooterLink>}<FooterLink to="/workbench">全部能力</FooterLink></FooterColumn>
    <FooterColumn title="账户"><FooterLink to="/packages">积分套餐</FooterLink><FooterLink to="/credits">积分明细</FooterLink><FooterLink to="/works">我的作品</FooterLink></FooterColumn>
    <FooterColumn title="支持"><FooterLink to="/help-center">帮助中心</FooterLink><FooterLink to="/tickets?type=complaint&compose=1">投诉举报</FooterLink></FooterColumn>
  </div><p className="landing-footer-copy">© 2026 {brand.name} · 案例素材版权归各自权利人所有。 · 湘ICP备2026060186号</p></div></footer>;
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) { return <div className="landing-footer-column"><h3>{title}</h3>{children}</div>; }
function FooterLink({ to, children }: { to: string; children: ReactNode }) { return <ProtectedLink className="landing-footer-link" to={to}>{children}</ProtectedLink>; }
