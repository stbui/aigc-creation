import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from './components';

export function LandingCta({ primaryTo }: { primaryTo: string }) {
  return <section className="landing-cta"><div className="landing-shell"><h2>把下一张好图，交给 AI</h2><p>上传一张商品图，先从一个场景开始。</p><Button asChild variant="secondary" size="lg" className="mt-7 rounded-full px-6 text-sm font-bold text-brand"><Link to={primaryTo}>开始创作 <ArrowRight size={16} aria-hidden /></Link></Button></div></section>;
}
