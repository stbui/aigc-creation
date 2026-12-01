/**
 * BatchResultList 共享样式 —— 原 `./BatchResultList.css` 转为 Tailwind（去手写 CSS）。
 *
 * 供 BatchResultList / BatchResultCardList / ShoppableCarouselResultList 共用。
 * 关键语义保留：
 *   - 窄屏覆盖用 `[@media(max-width:...)]:` 闭区间媒体变体；
 *   - 覆盖用 `!` 后缀保证压过基础档；
 *   - 设计令牌一律消费 `var(--*)`，不写裸 hex / 裸 px（base.css 的 u-font-* / u-p-*
 *     工具类已内联为 Tailwind 任意值）。
 *   - 复杂选择器（`.pd-result-source-grid:not(.is-single)` 等）在组件层通过条件类名表达，
 *     Tailwind 无法直接表达 `:not()` 后代选择器。
 */

/* ── 列表根 ────────────────────────────────────────────────────── */

export const PD_RESULT_LIST =
  'flex-1 min-h-0 overflow-y-auto flex flex-col gap-[var(--space-12)] pb-[var(--space-4)] [@media(max-width:900px)]:overflow-visible';

export const PD_RESULT_ROW =
  'flex-none p-[var(--space-12)_14px_14px] border border-[var(--border)] rounded-[var(--radius-card)] bg-[var(--card-bg)] [@media(max-width:640px)]:p-[var(--space-10)_var(--space-12)_var(--space-12)]';

export const PD_RESULT_HEAD = 'flex items-center gap-[var(--space-10)] min-w-0 mb-[var(--space-10)]';

export const PD_RESULT_DATE = 'flex-none font-semibold tabular-nums text-[color:var(--text-body)] text-[12px]';

export const PD_RESULT_PROMPT =
  'flex-1 min-w-0 overflow-hidden text-overflow-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

export const PD_RESULT_DELETE = [
  'flex-none inline-grid place-items-center w-[26px] h-[26px] border-0 rounded-[var(--radius-control)] bg-transparent text-[color:var(--text-desc)] cursor-pointer transition-[color_0.15s,background_0.15s]',
  'hover:not-disabled:text-[color:var(--danger-text)] hover:not-disabled:bg-[var(--danger-soft-bg)] disabled:opacity-45 disabled:cursor-not-allowed',
].join(' ');

/* ── 卡片布局 ──────────────────────────────────────────────────── */

export const PD_RESULT_CARD = 'p-[var(--space-16)]';

export const PD_RESULT_CARD_HEAD = 'items-start mb-[var(--space-8)]';

export const PD_RESULT_CARD_TITLE =
  'flex-1 min-w-0 flex items-baseline justify-between gap-[var(--space-12)] [@media(max-width:640px)]:items-start [@media(max-width:640px)]:flex-col [@media(max-width:640px)]:gap-[var(--space-2)]';

export const PD_RESULT_CARD_TITLE_STRONG =
  'min-w-0 overflow-hidden text-overflow-ellipsis whitespace-nowrap text-[color:var(--text-strong)] font-bold leading-[1.5] text-[16px]';

export const PD_RESULT_CARD_TITLE_TIME =
  'flex-none text-[color:var(--text-desc)] tabular-nums leading-[1.5] text-[12px]';

export const PD_RESULT_CARD_META = 'flex flex-wrap items-center gap-[var(--space-6)] mb-[var(--space-12)]';

export const PD_RESULT_META_CHIP =
  'inline-flex items-center h-[22px] px-[var(--space-8)] rounded-[var(--radius-pill)] bg-[var(--surface)] text-[color:var(--text-body)] font-medium leading-[1] whitespace-nowrap tabular-nums text-[12px]';

export const PD_RESULT_STATUS =
  'inline-flex items-center h-[22px] px-[var(--space-8)] rounded-[var(--radius-pill)] bg-[var(--surface)] text-[color:var(--text-body)] font-medium leading-[1] whitespace-nowrap text-[12px]';

export const PD_RESULT_STATUS_PROCESSING = 'bg-[var(--warn-bg)] text-[color:var(--warn-text)]';
export const PD_RESULT_STATUS_DONE = 'bg-[var(--success-soft-bg)] text-[color:var(--success-text)]';
export const PD_RESULT_STATUS_PARTIAL = 'bg-[var(--warn-bg)] text-[color:var(--warn-text)]';
export const PD_RESULT_STATUS_FAILED = 'bg-[var(--danger-soft-bg)] text-[color:var(--danger-soft-text)]';

/* ── 原图区 ────────────────────────────────────────────────────── */

export const PD_RESULT_CARD_SOURCE =
  'flex items-center justify-between gap-[var(--space-12)] mb-[var(--space-12)] border border-[var(--border-soft)] rounded-[var(--radius-control)] bg-[var(--surface)] [@media(max-width:640px)]:items-start [@media(max-width:640px)]:flex-col';

export const PD_RESULT_CARD_SOURCE_MAIN =
  'flex-1 min-w-0 flex items-center gap-[var(--space-10)] [@media(max-width:640px)]:w-full';

export const PD_RESULT_CARD_SOURCE_THUMBS = 'flex flex-wrap gap-[var(--space-6)]';

export const PD_RESULT_SOURCE_THUMB =
  'relative block w-[52px] h-[52px] aspect-[1] min-w-0 p-0 overflow-hidden border border-[var(--border-soft)] rounded-[var(--radius-control)] bg-[var(--card-bg)] cursor-pointer transition-[border-color_0.15s] hover:not-disabled:border-[var(--brand-light)] disabled:cursor-default';

export const PD_RESULT_CARD_SOURCE_EMPTY = 'flex-none text-[color:var(--text-desc)] text-[12px]';

export const PD_RESULT_REGENERATE = [
  'flex-none inline-flex items-center justify-center gap-[5px] h-[30px] px-[var(--space-12)] border border-[var(--brand)] rounded-[var(--radius-control)] bg-transparent text-[color:var(--brand)] font-semibold cursor-pointer transition-[background_0.15s,border-color_0.15s,color_0.15s] text-[12px]',
  'hover:not-disabled:bg-[var(--brand-bg)] disabled:border-[var(--border)] disabled:text-[color:var(--text-desc)] disabled:cursor-not-allowed',
].join(' ');

export const PD_RESULT_DOWNLOAD_ALL = [
  'flex-none inline-flex items-center justify-center gap-[5px] h-[30px] px-[var(--space-12)] border border-[var(--brand)] rounded-[var(--radius-control)] bg-[var(--brand)] text-[color:var(--card-bg)] font-semibold cursor-pointer transition-[background_0.15s,border-color_0.15s] text-[12px]',
  'hover:not-disabled:border-[var(--brand-hover)] hover:not-disabled:bg-[var(--brand-hover)] disabled:border-[var(--border)] disabled:bg-[var(--border)] disabled:text-[color:var(--text-desc)] disabled:cursor-not-allowed [@media(max-width:640px)]:align-self-stretch',
].join(' ');

/* ── 生成图网格与单格 ──────────────────────────────────────────── */

export const PD_RESULT_CARD_GRID =
  'grid grid-cols-[repeat(5,minmax(0,1fr))] gap-[var(--space-12)] [@media(max-width:640px)]:gap-[var(--space-8)]';

export const PD_RESULT_CELL =
  'flex-[1_1_84px] min-w-[84px] max-w-[124px] m-0 flex flex-col gap-[var(--space-6)] [@media(max-width:640px)]:min-w-[96px] [@media(max-width:640px)]:max-w-[108px]';

export const PD_RESULT_CELL_CARD = 'w-full max-w-none min-w-0';

export const PD_RESULT_CELL_SOURCE_MULTIPLE = 'flex-[0_0_132px] min-w-[132px] max-w-[132px]';

/* 原图格: 作为参照物与产出区分, 稍深的描边 (在 PD_RESULT_THUMB / PD_RESULT_SOURCE_THUMB 上表达) */


export const PD_RESULT_LABEL =
  'leading-[1.5] text-[color:var(--text-muted)] text-center overflow-hidden text-overflow-ellipsis whitespace-nowrap text-[12px]';

export const PD_RESULT_LABEL_CARD =
  'leading-[1.5] text-[color:var(--text-strong)] font-[650] text-center overflow-hidden text-overflow-ellipsis whitespace-nowrap text-[12px]';

export const PD_RESULT_STRIP = 'flex items-start gap-[var(--space-12)] overflow-x-auto pb-[var(--space-2)]';

/* ── 缩略图与非图状态 ─────────────────────────────────────────── */

export const PD_RESULT_THUMB =
  'block w-full aspect-[3/4] p-0 overflow-hidden border border-[var(--border-soft)] rounded-[var(--radius-control)] bg-[var(--surface)] cursor-pointer transition-[border-color_0.15s] hover:not-disabled:border-[var(--brand-light)] disabled:cursor-default';

export const PD_RESULT_THUMB_STATE =
  'flex flex-col items-center justify-center gap-[var(--space-6)] text-[color:var(--text-desc)] cursor-default';

export const PD_RESULT_THUMB_PENDING = 'border-style-dashed text-[color:var(--text-muted)]';

export const PD_RESULT_THUMB_FAILED =
  'p-[var(--space-12)] border-style-dashed border-[color-mix(in_srgb,var(--danger-soft-text)_18%,var(--border))]';

export const PD_RESULT_THUMB_FAILED_BG =
  'bg-[radial-gradient(circle,color-mix(in_srgb,var(--danger-soft-text)_6%,transparent)_1px,transparent_1.2px)_0_0_/_12px_12px] bg-[linear-gradient(145deg,color-mix(in_srgb,var(--danger-soft-bg)_52%,var(--card-bg)),var(--surface-tint))]';

export const PD_RESULT_THUMB_FAILED_HOVER =
  'border-[color-mix(in_srgb,var(--danger-soft-text)_22%,var(--border))]';

export const PD_RESULT_THUMB_EMPTY = 'border-style-dashed';

export const PD_RESULT_FAILURE_LABEL =
  'inline-flex items-center h-[24px] px-[9px] rounded-[var(--radius-pill)] border border-[color-mix(in_srgb,var(--danger-soft-text)_16%,var(--border-soft))] bg-[color-mix(in_srgb,var(--danger-soft-bg)_78%,var(--card-bg))] text-[color:var(--danger-soft-text)] font-semibold leading-[1] text-[12px]';

/* ── 下载叠加 ──────────────────────────────────────────────────── */

export const PD_RESULT_THUMB_WRAP = 'relative group';

export const PD_RESULT_DOWNLOAD =
  'absolute right-[6px] bottom-[6px] inline-grid place-items-center w-[26px] h-[26px] border-0 rounded-[var(--radius-control)] bg-[color-mix(in_srgb,var(--text-strong)_72%,transparent)] text-[color:var(--card-bg)] cursor-pointer opacity-0 transition-[opacity_0.15s] group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100';

/* ── 原图格栅格 ────────────────────────────────────────────────── */

export const PD_RESULT_SOURCE_GRID =
  'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[var(--space-4)]';

export const PD_RESULT_SOURCE_GRID_SINGLE = 'grid-cols-[1fr]';
export const PD_RESULT_THUMB_SOURCE_BORDER = 'border-[color:var(--border)]';
export const PD_RESULT_SOURCE_THUMB_SOURCE_BORDER = 'border-[color:var(--border)]';

export const PD_RESULT_SOURCE_GRID_NON_SINGLE = 'grid-cols-[repeat(2,minmax(0,1fr))]';
// 非 single 时缩略图改正方形：在组件层通过条件类名表达，Tailwind 无法直接表达 :not() 后代选择器

export const PD_RESULT_SOURCE_INDEX =
  'absolute top-[5px] left-[5px] grid place-items-center min-w-[18px] h-[18px] px-[var(--space-4)] rounded-[9px] bg-[color-mix(in_srgb,var(--text-strong)_72%,transparent)] text-[color:var(--card-bg)] font-semibold tabular-nums text-[12px]';

export const PD_RESULT_SOURCE_THUMB_IMG = 'block w-full h-full object-cover';

export const PD_RESULT_THUMB_IMG = 'block w-full h-full object-contain';

/* ── 模板标签 ──────────────────────────────────────────────────── */

export const PD_RESULT_TEMPLATE =
  'flex-none text-[color:var(--brand)] bg-[var(--brand-bg)] rounded-[var(--radius-tag)] px-[var(--space-6)] py-[1px]';
