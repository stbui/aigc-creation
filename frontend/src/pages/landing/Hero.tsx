import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';

import { HERO_SHOTS } from './constants';
import { Button, ProtectedLink } from './components';

interface LandingHeroProps {
  /** 首屏文案里的能力数：运行时可见能力数 */
  totalCapabilities: number;
  /** 主 CTA 目标：首个可见核心场景，未到达清单时为工作台 */
  primaryTo: string;
}

/**
 * 首屏：深色品牌视觉 + 编辑部式大标题，右侧真实产出拼贴。
 *
 * 2026-11-21 组件层重构：徽标换 `Badge`、两个 CTA 换 `Button asChild`（语义是
 * 链接，外观是按钮）。拼贴的网格比例与错落旋转是版面编排，不是控件外观。
 */
export function LandingHero({ totalCapabilities, primaryTo }: LandingHeroProps) {
  return (
    <section className="landing-hero">
      <div className="landing-shell landing-hero-grid">
        <div className="landing-hero-copy">
          <span className="landing-hero-eyebrow">个人视觉工作台 · {totalCapabilities} 项能力</span>
          <h1>
            让商品图
            <em>长成一套视觉</em>
          </h1>
          <p className="landing-hero-lede">
            一个人，也能完成商品主图、场景图、卖点图与详情长图。
            从灵感到成稿，在同一个工作台里逐步完成。
          </p>
          <div className="landing-hero-actions">
            <Button
              asChild
              size="lg"
              className="landing-primary-button"
            >
              <ProtectedLink to={primaryTo}>
                开始创作
                <ArrowRight size={16} aria-hidden />
              </ProtectedLink>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="landing-ghost-button"
            >
              <Link to="#scenes">
                <Play size={15} fill="currentColor" aria-hidden />
                看看能做什么
              </Link>
            </Button>
          </div>
          <ul className="landing-hero-proof">
            {['个人创作示例', '按规则处理失败任务', '作品可保存复用'].map((proof) => <li key={proof}>{proof}</li>)}
          </ul>
        </div>

        <div className="landing-hero-collage" aria-hidden>
          {HERO_SHOTS.map((shot, index) => (
            <figure key={shot.src} className="landing-hero-shot">
              <img
                className="block size-full min-h-0 object-cover"
                src={shot.src}
                alt=""
                width={600}
                height={800}
                loading={index < 2 ? 'eager' : 'lazy'}
              />
              <figcaption>
                {shot.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
