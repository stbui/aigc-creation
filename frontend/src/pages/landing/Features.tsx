import { ArrowRight } from 'lucide-react';
import { A } from './constants';
import { Button, ProtectedLink } from './components';
import { LandingHeading, LandingKicker, LandingLede, LandingSection } from './Section';

export function LandingFeatures({ canUse }: { canUse: (capability: string) => boolean }) {
  const featureCards = [
    { title: '详情图组，逐步做完整', points: ['把参数和卖点转成可视化内容', '模块化输出，方便继续排版', '减少重复制作时间'], capability: 'detail_image', to: '/product-detail' },
    { title: '风格参考，轻松做变化', points: ['参考原图氛围和构图方向', '快速尝试不同视觉方案', '替换主体后继续调整画面'], capability: 'hot_remake', to: '/viral-clone' },
  ];

  return <LandingSection>
    <div className="landing-section-heading"><div><LandingKicker>产品特性</LandingKicker><LandingHeading>为个人创作者准备的视觉工作台</LandingHeading><LandingLede>上传、生成、调整与下载，一个人也能完成一套商品视觉。</LandingLede></div></div>
    <div className="landing-feature-panel">
      <div><h3>从一张商品图开始，慢慢做出一套视觉</h3><FeaturePoints points={['减少布景、拍摄与修图的重复工作', '一张图尝试多种场景和版式方向', '成稿可继续调整，再决定发布到哪里']} />{canUse('main_image') && <Button asChild className="mt-7 rounded-full px-5 text-sm font-bold"><ProtectedLink to="/product-kit">开始尝试 <ArrowRight size={15} aria-hidden /></ProtectedLink></Button>}</div>
      <div className="landing-feature-mosaic"><img src={`${A}/feat/top_01.png`} alt="" width="1254" height="1254" loading="lazy" />{[`${A}/feat/left_01.png`, `${A}/feat/right_02.png`, `${A}/feat/top_02.png`, `${A}/feat/top_03.png`].map((src) => <img key={src} src={src} alt="" width="800" height="800" loading="lazy" />)}</div>
    </div>
    <div className="landing-feature-cards">{featureCards.map((card) => <article className="landing-feature-card" key={card.title}><h3>{card.title}</h3><FeaturePoints points={card.points} />{canUse(card.capability) && <ProtectedLink className="landing-text-link" to={card.to}>去试试 <ArrowRight size={14} aria-hidden /></ProtectedLink>}</article>)}</div>
  </LandingSection>;
}

function FeaturePoints({ points }: { points: string[] }) {
  return <ul className="landing-feature-points">{points.map((point) => <li key={point}>{point}</li>)}</ul>;
}
