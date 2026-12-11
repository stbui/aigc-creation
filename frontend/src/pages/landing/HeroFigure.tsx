import { useId } from 'react';

/**
 * 首页的原创持剑人物 —— 纯 SVG 绘制，不复用任何图片素材。
 *
 * 采用梦幻西游式的「厚描边 + 平涂 + 一点高光」画法：描边比色块更深一档，
 * 颜色全部引用 tokens.css §3.10 的 --fw-* 令牌，由 style.css 里的
 * .xiyou-figure 统一挂载。衣袂飘带的摆动走 4.5s 缓动，配合页面加载时
 * 「自下而上」的显影，读起来是一幅立绘而不是一个图标。
 */
export function HeroFigure() {
  const uid = useId().replace(/:/g, '');
  const robe = `fig-robe-${uid}`;
  const cape = `fig-cape-${uid}`;
  const skin = `fig-skin-${uid}`;
  const glow = `fig-glow-${uid}`;

  return (
    <svg
      className="xiyou-figure"
      viewBox="0 0 320 520"
      role="img"
      aria-label="持剑而立的国风少女立绘"
    >
      <defs>
        <linearGradient id={robe} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--fw-robe-hi)" />
          <stop offset=".55" stopColor="var(--fw-robe)" />
          <stop offset="1" stopColor="var(--fw-robe-lo)" />
        </linearGradient>
        <linearGradient id={cape} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--fw-sash-hi)" />
          <stop offset="1" stopColor="var(--fw-sash-lo)" />
        </linearGradient>
        <linearGradient id={skin} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--fw-skin-hi)" />
          <stop offset="1" stopColor="var(--fw-skin)" />
        </linearGradient>
        <radialGradient id={glow} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="var(--fw-gold-bright)" stopOpacity=".45" />
          <stop offset="1" stopColor="var(--fw-gold-bright)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="160" cy="488" rx="104" ry="18" fill="var(--fw-ink)" opacity=".55" />
      <circle cx="160" cy="270" r="150" fill={`url(#${glow})`} />

      {/* 飘带：先落最远的丝带，再叠人像 */}
      <g className="xiyou-figure-ribbons" strokeLinecap="round" fill="none">
        <path d="M186 236 C 236 250, 262 304, 250 372 C 246 398, 232 414, 220 430" stroke="var(--fw-sash)" strokeWidth="13" opacity=".9" />
        <path d="M186 236 C 236 250, 262 304, 250 372 C 246 398, 232 414, 220 430" stroke="var(--fw-sash-hi)" strokeWidth="4" opacity=".55" />
        <path d="M132 240 C 86 268, 70 330, 90 392" stroke="var(--fw-robe-hi)" strokeWidth="10" opacity=".75" />
      </g>

      {/* 外袍 / 下摆 */}
      <path
        d="M132 238 C 104 276, 96 344, 90 452 C 98 470, 120 478, 160 478 C 200 478, 222 470, 230 452 C 224 344, 216 276, 188 238 Z"
        fill={`url(#${robe})`}
        stroke="var(--fw-robe-line)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M150 252 C 142 330, 140 404, 146 470" stroke="var(--fw-robe-line)" strokeWidth="2.4" opacity=".7" fill="none" />
      <path d="M170 252 C 178 330, 180 404, 174 470" stroke="var(--fw-robe-line)" strokeWidth="2.4" opacity=".7" fill="none" />
      <path d="M112 352 C 132 366, 188 366, 208 352" stroke="var(--fw-gold)" strokeWidth="2.6" fill="none" opacity=".85" />

      {/* 内衬 / 前襟 */}
      <path d="M146 236 L160 292 L174 236 C 168 228, 152 228, 146 236 Z" fill="var(--fw-robe-hi)" stroke="var(--fw-robe-line)" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M160 250 L160 470" stroke="var(--fw-robe-line)" strokeWidth="2" opacity=".5" />

      {/* 腰带与结 */}
      <path d="M122 246 C 140 258, 180 258, 198 246 L 196 262 C 178 274, 142 274, 124 262 Z" fill={`url(#${cape})`} stroke="var(--fw-sash-lo)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M150 268 L146 318 M170 268 L176 312" stroke="var(--fw-sash-hi)" strokeWidth="5" strokeLinecap="round" />

      {/* 后臂 + 前臂 */}
      <path d="M196 240 C 214 262, 220 292, 214 316" stroke="var(--fw-robe)" strokeWidth="18" strokeLinecap="round" fill="none" />
      <path d="M214 316 C 216 330, 212 344, 204 352" stroke={`url(#${skin})`} strokeWidth="12" strokeLinecap="round" fill="none" />

      {/* 长剑（斜置） */}
      <g strokeLinecap="round">
        <path d="M96 470 L262 150" stroke="var(--fw-blade)" strokeWidth="7" />
        <path d="M96 470 L262 150" stroke="var(--fw-blade-hi)" strokeWidth="2" opacity=".9" />
        <path d="M116 446 L136 448" stroke="var(--fw-gold-deep)" strokeWidth="7" />
        <path d="M146 474 L166 476" stroke="var(--fw-cinnabar)" strokeWidth="8" />
        <path d="M150 482 L142 504" stroke="var(--fw-cinnabar-deep)" strokeWidth="5" />
      </g>

      {/* 前臂握剑 */}
      <path d="M132 240 C 114 262, 110 292, 122 310" stroke="var(--fw-robe)" strokeWidth="17" strokeLinecap="round" fill="none" />
      <path d="M122 310 C 126 322, 134 330, 140 334" stroke={`url(#${skin})`} strokeWidth="12" strokeLinecap="round" fill="none" />

      {/* 颈与头 */}
      <path d="M152 214 L168 214 L168 232 C 162 238, 158 238, 152 232 Z" fill="var(--fw-skin)" />
      <ellipse cx="160" cy="180" rx="34" ry="38" fill={`url(#${skin})`} stroke="var(--fw-skin-line)" strokeWidth="2.4" />
      {/* 发：后发、侧发、发髻 */}
      <path d="M126 180 C 120 132, 140 112, 160 112 C 180 112, 200 132, 194 180 C 200 160, 204 196, 192 214 C 188 190, 182 170, 160 168 C 138 170, 132 190, 128 214 C 116 196, 120 160, 126 180 Z" fill="var(--fw-hair)" stroke="var(--fw-hair-line)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M136 190 C 130 236, 122 284, 112 322" stroke="var(--fw-hair)" strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M184 190 C 190 236, 198 284, 208 322" stroke="var(--fw-hair)" strokeWidth="13" strokeLinecap="round" fill="none" />
      <circle cx="160" cy="106" r="17" fill="var(--fw-hair)" stroke="var(--fw-hair-line)" strokeWidth="2.4" />
      {/* 发饰：金簪 + 珠花 */}
      <path d="M146 100 L176 92" stroke="var(--fw-gold)" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="180" cy="91" r="4" fill="var(--fw-cinnabar)" stroke="var(--fw-gold-bright)" strokeWidth="1.4" />
      <path d="M188 98 l6 8 M196 96 l-2 10" stroke="var(--fw-gold-bright)" strokeWidth="2" strokeLinecap="round" />
      {/* 面部：眉、闭眼、颊色 */}
      <path d="M144 170 q6 -4 12 0 M164 170 q6 -4 12 0" stroke="var(--fw-hair-line)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M147 180 q5 4 9 0 M164 180 q5 4 9 0" stroke="var(--fw-hair-line)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M156 194 q4 3 8 0" stroke="var(--fw-cinnabar)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="143" cy="188" rx="6" ry="3.4" fill="var(--fw-cinnabar)" opacity=".22" />
      <ellipse cx="177" cy="188" rx="6" ry="3.4" fill="var(--fw-cinnabar)" opacity=".22" />
      {/* 围巾 / 领口 */}
      <path d="M136 224 C 148 234, 172 234, 184 224 C 180 240, 170 244, 160 244 C 150 244, 140 240, 136 224 Z" fill="var(--fw-cream)" stroke="var(--fw-robe-line)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M184 230 C 198 244, 206 258, 206 274" stroke="var(--fw-cream)" strokeWidth="9" strokeLinecap="round" fill="none" />
    </svg>
  );
}
