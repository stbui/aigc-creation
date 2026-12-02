import { Link } from 'react-router-dom';
import { ArrowRight, Check, Play, Sparkles } from 'lucide-react';

import { HERO_SHOTS } from './constants';
import { Badge, Button } from './components';

interface LandingHeroProps {
  /** 首屏文案里的能力数：运行时可见能力数 */
  totalCapabilities: number;
  /** 主 CTA 目标：首个可见核心场景，未到达清单时为工作台 */
  primaryTo: string;
}

/**
 * 首屏：深色品牌视觉 + 左侧结果导向文案，右侧真实产出拼贴。
 *
 * 2026-11-21 组件层重构：徽标换 `Badge`、两个 CTA 换 `Button asChild`（语义是
 * 链接，外观是按钮）。拼贴的网格比例与错落旋转是版面编排，不是控件外观。
 */
export function LandingHero({ totalCapabilities, primaryTo }: LandingHeroProps) {
  return (
    <section className="relative overflow-hidden bg-[var(--surface-ink)] text-card" style={HERO_BACKGROUND}>
      <div className="pointer-events-none absolute -right-28 -top-36 size-[520px] rounded-full border border-[var(--landing-border-soft)]" />
      <div className="pointer-events-none absolute right-24 -top-24 size-[360px] rounded-full border border-[var(--landing-border-soft)] max-[900px]:right-[-180px]" />
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-16 px-8 pt-20 pb-20 max-[1200px]:gap-10 max-[900px]:grid-cols-1 max-[900px]:gap-12 max-[900px]:px-5 max-[900px]:pt-14 max-[900px]:pb-14">
        <div className="min-w-0 max-[900px]:max-w-[680px]">
          <Badge
            variant="outline"
            className="h-auto gap-1.5 rounded-full border-[var(--landing-border-strong)] bg-[var(--landing-surface-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-[color:var(--on-brand)] backdrop-blur"
          >
            <Sparkles size={13} aria-hidden />
            货觉AI · {totalCapabilities} 项电商视觉能力
          </Badge>
          <h1 className="mt-6 text-[56px] leading-[1.12] font-bold tracking-[-2.2px] text-[color:var(--on-brand)] max-[1200px]:text-[46px] max-[900px]:text-[42px] max-[640px]:text-[34px] max-[640px]:tracking-[-1px]">
            让商品图
            <br />
            <em className="bg-[linear-gradient(96deg,var(--brand-light)_10%,var(--brand-gradient-end)_90%)] bg-clip-text text-transparent [font-style:normal]">
              自己长成一套视觉
            </em>
          </h1>
          <p className="mt-5 max-w-[520px] text-[16px] leading-[1.85] text-[color:var(--landing-text-soft)]">
            上传一张商品图，快速延展主图、场景图、卖点图与详情长图。
            从灵感到上架素材，全部在同一个工作台完成。
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 gap-1.5 bg-[var(--on-brand)] px-6 text-[14.5px] font-semibold text-[var(--surface-ink)] shadow-brand-2 hover:bg-[var(--landing-cta-hover)]"
            >
              <Link to={primaryTo}>
                免费开始
                <ArrowRight size={16} aria-hidden />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 gap-2 border-[var(--landing-border-muted)] bg-[var(--landing-surface-faint)] px-5.5 text-[14.5px] font-semibold text-[color:var(--on-brand)] hover:border-[var(--landing-border-strong)] hover:bg-[var(--landing-surface-soft)] hover:text-[color:var(--on-brand)]"
            >
              <Link to="#scenes">
                <Play size={15} fill="currentColor" aria-hidden />
                看看能做什么
              </Link>
            </Button>
          </div>
          <ul className="mt-7 flex list-none flex-wrap gap-x-5.5 gap-y-2 p-0 text-[13px] text-[color:var(--landing-text-muted)]">
            {['真实模型产出', '失败原额退还', '生成即入库'].map((proof) => (
              <li key={proof} className="inline-flex items-center gap-1.5">
                <Check size={14} aria-hidden className="shrink-0 text-[var(--brand-light)]" />
                {proof}
              </li>
            ))}
          </ul>
        </div>

        <div
          className="relative grid grid-cols-[1.08fr_0.92fr] grid-rows-[1fr_0.78fr] gap-3.5 max-[900px]:mx-auto max-[900px]:mt-2 max-[900px]:max-w-[640px]"
          aria-hidden
        >
          {HERO_SHOTS.map((shot, index) => (
            <figure
              key={shot.src}
              className={`relative m-0 overflow-hidden rounded-[18px] border border-[var(--landing-border-muted)] bg-[var(--landing-surface-soft)] shadow-3 ${index === 0 ? 'row-span-2' : ''} ${index === 3 ? 'absolute right-5 bottom-5 z-[1] h-[180px] w-[180px] max-[900px]:h-[150px] max-[900px]:w-[150px] max-[640px]:right-3 max-[640px]:bottom-3 max-[640px]:h-[120px] max-[640px]:w-[120px]' : ''} ${HERO_TILT[index] ?? ''}`}
            >
              <img
                className="block size-full min-h-0 object-cover"
                src={shot.src}
                alt=""
                width={600}
                height={800}
                loading={index < 2 ? 'eager' : 'lazy'}
              />
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-[var(--surface-ink)]/70 px-2.5 py-1 text-xs font-medium text-[color:var(--on-brand)] backdrop-blur-[6px]">
                {shot.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 首屏两处径向光晕：纯装饰背景，没有交互语义，故按令牌写成内联背景图 */
const HERO_BACKGROUND = {
  backgroundImage:
    'radial-gradient(640px 420px at 12% 4%, color-mix(in srgb, var(--brand) 42%, transparent) 0%, transparent 70%), radial-gradient(680px 420px at 90% 8%, color-mix(in srgb, var(--brand-light) 24%, transparent) 0%, transparent 68%)',
};

/** 四张拼贴的错落旋转；≤640px 复位，窄屏旋转会互相压住 */
const HERO_TILT = [
  'translate-y-3 -rotate-[1.2deg] max-[640px]:translate-y-0 max-[640px]:rotate-0',
  '-translate-y-1.5 rotate-1 max-[640px]:translate-y-0 max-[640px]:rotate-0',
  'translate-y-2 rotate-1 max-[640px]:translate-y-0 max-[640px]:rotate-0',
  '-translate-y-4 -rotate-1 max-[640px]:translate-y-0 max-[640px]:rotate-0',
];
