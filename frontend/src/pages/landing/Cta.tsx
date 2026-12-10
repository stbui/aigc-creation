import { ArrowRight } from 'lucide-react';
import { Button, ProtectedLink } from './components';

export function LandingCta({ primaryTo }: { primaryTo: string }) {
  return <section className="landing-cta"><div className="landing-shell"><h2>从一张商品图，开始你的创作</h2><p>选择一个场景，先做出第一版，再按需要继续调整。</p><Button asChild variant="secondary" size="lg" className="mt-7 rounded-full px-6 text-sm font-bold text-brand"><ProtectedLink to={primaryTo}>开始创作 <ArrowRight size={16} aria-hidden /></ProtectedLink></Button></div></section>;
}
