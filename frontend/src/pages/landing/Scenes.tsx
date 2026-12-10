import { ArrowUpRight } from 'lucide-react';
import { A, type BizCard } from './constants';
import { LandingHeading, LandingKicker, LandingLede, LandingSection } from './Section';
import { ProtectedLink } from './components';

export function LandingScenes({ cards }: { cards: BizCard[] }) {
  return (
    <LandingSection id="scenes">
      <div className="landing-section-heading">
        <div>
          <LandingKicker>核心场景</LandingKicker>
          <LandingHeading>一张商品图，展开更多灵感</LandingHeading>
          <LandingLede>主图、详情、风格参考，从构思到成稿都能在同一个工作台完成。</LandingLede>
        </div>
        <ProtectedLink className="landing-text-link" to="/workbench">查看全部创作工具 <ArrowUpRight size={15} aria-hidden /></ProtectedLink>
      </div>
      <div className="landing-scenes-grid">
        {cards.map((card) => (
          <ProtectedLink key={card.title} className="landing-scene-card" to={card.to}>
            <div className="landing-scene-image"><img src={card.img} alt="" width="1712" height="800" loading="lazy" /></div>
            <div className="landing-scene-content">
              <h3 className="landing-scene-title"><img src={`${A}/icons/${card.icon}.svg`} alt="" aria-hidden loading="lazy" />{card.title}</h3>
              <p className="landing-scene-desc">{card.desc}</p>
            </div>
          </ProtectedLink>
        ))}
      </div>
    </LandingSection>
  );
}
