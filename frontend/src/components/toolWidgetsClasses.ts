/**
 * ToolWidgets（修图系工具页共享控件）的类串 —— 原 `./ToolWidgets.css` 转为
 * Tailwind；`tool-workspace.css` 里 `.background-custom-picker` / `.retouch-mode-options`
 * / `.tool-custom-color` / 卡片标题行的骨架规则也一并收进本文件。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。数值均来自线上实拍 computed styles：
 * 色板 40px 圆形、901–1200 转为 4 列网格；胶囊单选 32px。
 */

/* ── 背景/商品颜色色板（线上实拍 background-color-options）────────── */
const TW_SWATCH_BASE =
  'grid size-10 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-transparent bg-transparent p-0 transition-colors hover:border-[var(--brand-light)] [&_svg]:rounded-full [&_svg]:bg-[var(--card-bg)] [&_svg]:p-[3px] [&_svg]:text-[color:var(--brand)]';

export const TW_SWATCH_OPTIONS = 'flex flex-wrap gap-x-4 gap-y-2.5';

export const TW_SWATCH = TW_SWATCH_BASE;

export const TW_SWATCH_ACTIVE = TW_SWATCH_BASE;

/** 白色块：描边防白底吞色 */
export const TW_SWATCH_WHITE = 'border-[var(--border-1)]! bg-[var(--card-bg)]!';

/** 透明底：棋盘格 */
export const TW_SWATCH_CHECKER =
  'bg-[var(--card-bg)] bg-[linear-gradient(45deg,var(--tool-surface-1)_25%,transparent_25%),linear-gradient(-45deg,var(--tool-surface-1)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,var(--tool-surface-1)_75%),linear-gradient(-45deg,transparent_75%,var(--tool-surface-1)_75%)] bg-[position:0_0,0_8px,8px_-8px,-8px_0] bg-[size:16px_16px]';

/** 白色 / 棋盘格选中时，勾换成白底紫块 */
export const TW_SWATCH_CHECK_ACTIVE =
  'rounded-full! bg-[var(--brand)]! p-[3px]! text-[color:var(--card-bg)]!';

/* ── 自定义颜色 ───────────────────────────────────────────────────── */
export const TW_CUSTOM_PICKER = 'inline-flex size-10 flex-none self-center';

export const TW_CUSTOM_TRIGGER =
  'grid size-10 cursor-pointer place-items-center overflow-hidden rounded-full border border-transparent bg-[url(/static/color.svg)] bg-cover bg-center bg-no-repeat p-0 text-[color:var(--text-muted)] [&_img]:block [&_img]:size-full';

export const TW_CUSTOM_TRIGGER_SELECTED =
  '[&_img]:hidden [&_.custom-check]:absolute [&_.custom-check]:top-1/2 [&_.custom-check]:left-1/2 [&_.custom-check]:-translate-x-1/2 [&_.custom-check]:-translate-y-1/2 [&_.custom-check]:rounded-full [&_.custom-check]:bg-[var(--card-bg)] [&_.custom-check]:text-[color:var(--brand)]';

export const TW_CUSTOM_LABEL =
  'grid gap-1.5 [&_span]:text-xs [&_span]:text-[color:var(--text-muted)]';

export const TW_CUSTOM_INPUT =
  'h-8 w-full rounded-[var(--radius-tag)] border border-[var(--border)] bg-[var(--card-bg)] px-3 py-[5px] font-[inherit] text-sm text-[color:var(--wb-text)] outline-none focus:border-[var(--brand-light)]';

/* ── ToolCard 变体 ─────────────────────────────────────────────────── */

/** 紧凑卡：14px 内边距与 16px 间距 */
export const TW_CARD_DENSE = 'p-3.5! gap-4!';

/** 标题行与内容之间留 16px，标题行内 h2 下留 12px */
export const TW_CARD_TITLE_GAP = 'mb-4! [&_h2]:mb-3';

/* ── 胶囊单选（线上实拍 retouch-mode-options）─────────────────────── */
export const TW_PILL_OPTIONS = 'flex flex-wrap gap-2.5';

const TW_PILL_BASE =
  'inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-[14px] text-[13px] text-[color:var(--wb-text)] hover:border-[var(--brand-light)] hover:text-[color:var(--brand)]';

export const TW_PILL = TW_PILL_BASE;

export const TW_PILL_ACTIVE =
  'border-[var(--brand-hover)] bg-[var(--brand-bg)] text-[color:var(--brand-hover)]';
