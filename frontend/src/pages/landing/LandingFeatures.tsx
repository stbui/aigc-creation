import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { A } from './constants';
import { Button } from './components';
import { LandingHeading, LandingKicker, LandingLede, LandingSection } from './LandingSection';

export function LandingFeatures({ canUse }: { canUse: (capability: string) => boolean }) {
  const featureCards = [
    { title: '详情图组，一次做完整', points: ['参数和卖点转成可视化内容', '模块化输出，方便直接排版落地', '减少重复制作时间'], capability: 'detail_image', to: '/product-detail' },
    { title: '爆款风格，快速复刻', points: ['保留原图氛围和构图逻辑', '跟款上新更快，减少试错', '替换主体也能保持画面统一'], capability: 'hot_remake', to: '/viral-clone' },
  ];

  return <LandingSection>
    <div className="landing-section-heading"><div><LandingKicker>产品特性</LandingKicker><LandingHeading>为电商而生的 AI 作图工作台</LandingHeading><LandingLede>上传、生成、下载，全流程在同一个页面完成。</LandingLede></div></div>
    <div className="landing-feature-panel">
      <div><h3>一张商品图，搞定全套图</h3><FeaturePoints points={['省下布景、拍摄、修图的重复成本', '一张图延展多套视觉，快速测试点击率', '风格统一，适合店铺、广告、详情页同步使用']} />{canUse('main_image') && <Button asChild className="mt-7 rounded-full px-5 text-sm font-bold"><Link to="/product-kit">去试试 <ArrowRight size={15} aria-hidden /></Link></Button>}</div>
      <div className="landing-feature-mosaic"><img src={`${A}/feat/top_01.png`} alt="" width="1254" height="1254" loading="lazy" />{[`${A}/feat/left_01.png`, `${A}/feat/right_02.png`, `${A}/feat/top_02.png`, `${A}/feat/top_03.png`].map((src) => <img key={src} src={src} alt="" width="800" height="800" loading="lazy" />)}</div>
    </div>
    <div className="landing-feature-cards">{featureCards.map((card) => <article className="landing-feature-card" key={card.title}><h3>{card.title}</h3><FeaturePoints points={card.points} />{canUse(card.capability) && <Link className="landing-text-link" to={card.to}>去试试 <ArrowRight size={14} aria-hidden /></Link>}</article>)}</div>
  </LandingSection>;
}

function FeaturePoints({ points }: { points: string[] }) {
  return <ul className="landing-feature-points">{points.map((point) => <li key={point}>{point}</li>)}</ul>;
}
