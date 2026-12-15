/**
 * 爆款复刻页皮肤类 —— 原 ./style.css 的 vc-* 规则逐条转为 Tailwind。
 *
 * 共享 tool-workspace.css 未进 @layer，未分层规则优先于 @layer utilities，
 * 因此覆盖共享骨架（pk-*）的规则带 `!` 后缀。本页独有选择器改为原子类 +
 * data 属性/命名 group：
 *   - group/cmp   = 图片放大按钮（mask 的 hover 源）
 *   - group/media = 对照格容器（浮层操作条的 hover 源）
 *   - group/card  = 对照格 figure（data-variant 提供 product/reference/output）
 *   - data-tone   = 状态徽标（done/processing/failed/partial）
 *   - data-current= 当前结果行
 */

/* ── 复刻程度选项 ── */
export const VC_DEGREE_OPTIONS = 'grid grid-cols-2 gap-[var(--space-16)]';
export const VC_DEGREE_OPTION = [
  'min-h-[86px] h-auto bg-[var(--surface)] border-0 rounded-[var(--radius-control)]',
  'px-[var(--space-16)] py-[var(--space-8)] flex flex-col items-start justify-start gap-[var(--space-8)]',
  'cursor-pointer text-left whitespace-normal font-[inherit] hover:bg-[var(--border)]',
  'data-[state=on]:bg-[var(--brand-bg)] data-[state=on]:hover:bg-[var(--brand-bg)]',
].join(' ');
export const VC_DEGREE_TITLE = 'flex items-center gap-[var(--space-8)] text-sm text-[color:var(--wb-text)] leading-[22px]';
/** 父级 ToggleGroupItem 带 group；data-state=on 命中父级 */
export const VC_DEGREE_DOT = [
  'size-[14px] rounded-full border border-[var(--border-dot)] bg-transparent shrink-0 box-border',
  'group-data-[state=on]:border-4 group-data-[state=on]:border-[var(--brand)] group-data-[state=on]:bg-[var(--card-bg)]',
].join(' ');
export const VC_DEGREE_DESC = 'text-xs text-[color:var(--text-desc)] leading-5';

/* ── 结果对照行 ── */
export const VC_RESULT_LOADING = [
  'flex-1 min-h-[240px] flex flex-col items-center justify-center gap-[var(--space-10)]',
  'text-[color:var(--text-desc)] text-[13px]',
].join(' ');
export const VC_RESULT_LOADING_GRID =
  'w-[min(100%,520px)] grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[var(--space-12)] max-[640px]:gap-[var(--space-6)]';
export const VC_RESULT_LIST = [
  'flex-1 min-h-0 overflow-y-auto flex flex-col gap-[var(--space-12)]',
  'py-0 pr-[var(--space-4)] pb-[var(--space-4)] pl-0 [scrollbar-gutter:stable]',
  'max-[900px]:overflow-visible',
].join(' ');
export const VC_RESULT_ROW = [
  'min-w-0 flex-none gap-0 p-0 overflow-hidden border border-[var(--border-soft)]',
  'rounded-[var(--radius-card)] bg-[var(--card-bg)]',
  'data-[current]:border-[var(--brand-light)] data-[current]:shadow-[var(--ring-brand)]',
].join(' ');
export const VC_RESULT_ROW_HEAD = [
  'min-w-0 flex items-start justify-between gap-[var(--space-10)]',
  'p-[var(--space-12)] mb-0',
  'max-[640px]:px-[var(--space-10)] max-[640px]:pt-[var(--space-10)] max-[640px]:pb-[var(--space-8)]',
].join(' ');
export const VC_RESULT_ROW_MAIN = 'min-w-0 flex flex-col gap-[var(--space-6)]';
export const VC_RESULT_ROW_META = [
  'min-w-0 flex flex-wrap items-center gap-[var(--space-8)] overflow-visible',
  'row-gap-[var(--space-4)] text-[color:var(--text-desc)] text-xs max-[640px]:gap-[var(--space-6)]',
].join(' ');
export const VC_RESULT_ROW_TITLE = [
  'max-w-[210px] overflow-hidden text-ellipsis whitespace-nowrap',
  'text-[color:var(--wb-text)] text-[13px] font-semibold leading-5',
].join(' ');
export const VC_RESULT_META_CHIPS = 'flex flex-wrap items-center gap-[var(--space-6)]';
export const VC_RESULT_META_CHIP = [
  'px-[7px] rounded-[var(--radius-pill)] bg-[var(--surface)]',
  'text-[color:var(--text-desc)] leading-5',
].join(' ');
export const VC_RESULT_STATUS = [
  'flex-none px-[7px] rounded-[var(--radius-pill)] leading-5',
  'bg-[var(--surface)] text-[color:var(--text-desc)]',
  'data-[tone=done]:bg-[var(--brand-bg)]! data-[tone=done]:text-[color:var(--brand)]!',
  'data-[tone=processing]:bg-[var(--warn-bg)]! data-[tone=processing]:text-[color:var(--warn-text)]!',
  'data-[tone=failed]:bg-[var(--danger-soft-bg)]! data-[tone=failed]:text-[color:var(--danger-soft-text)]!',
  'data-[tone=partial]:bg-[var(--danger-soft-bg)]! data-[tone=partial]:text-[color:var(--danger-soft-text)]!',
].join(' ');
export const VC_RESULT_ACTIONS = 'flex-none flex items-center gap-[var(--space-4)]';
export const VC_RESULT_REGENERATE = 'text-[color:var(--text-desc)] hover:text-[color:var(--brand)]';
export const VC_RESULT_DELETE = 'flex-none text-[color:var(--text-desc)] hover:text-[color:var(--danger-soft-text)]';
export const VC_RESULT_ROW_CONTENT = [
  'min-w-0 px-0 pt-0 pb-[var(--space-12)]',
  'max-[640px]:px-[var(--space-10)] max-[640px]:pb-[var(--space-10)]',
].join(' ');

/* ── 三格对照 ── */
export const VC_COMPARE_GRID = [
  'grid grid-cols-[repeat(3,minmax(0,1fr))] items-start gap-[var(--space-12)]',
  'max-[900px]:grid-cols-[repeat(2,minmax(0,1fr))]',
  'max-[640px]:gap-[var(--space-6)] max-[480px]:grid-cols-1',
].join(' ');
/** figure 上加 group/card + group/media + data-variant */
export const VC_COMPARE_CARD = 'group/card group/media min-w-0 m-0 flex flex-col gap-[7px]';
export const VC_COMPARE_MEDIA = [
  'relative aspect-square overflow-hidden border-0 rounded-[var(--radius-control)]',
  'bg-[var(--surface)]',
  'group-data-[variant=reference]/card:bg-[var(--brand-bg)]!',
  'group-data-[variant=output]/card:bg-[var(--brand-bg)]!',
].join(' ');
/** button 上加 group/cmp */
export const VC_COMPARE_OPEN = [
  'relative block size-full p-0 overflow-hidden border-0 box-border',
  'bg-transparent cursor-zoom-in group/cmp',
  '[&>img]:size-full [&>img]:block [&>img]:object-cover',
  '[&>img]:transition-transform [&>img]:duration-200 [&>img]:ease-out',
  'hover:[&>img]:scale-[1.025]',
].join(' ');
export const VC_COMPARE_OPEN_MASK = [
  'absolute inset-0 grid place-items-center text-[color:var(--card-bg)]',
  'bg-[var(--media-overlay-soft)] opacity-0 transition-opacity duration-150 ease-out',
  'group-hover/cmp:opacity-100 group-focus-visible/cmp:opacity-100',
].join(' ');
export const VC_PRODUCT_GALLERY = 'size-full flex flex-col gap-[var(--space-4)] p-[var(--space-4)] box-border';
export const VC_PRODUCT_GALLERY_OPEN = 'flex-1 min-w-0 min-h-0 h-auto rounded-[calc(var(--radius-control)_-_2px)]!';
export const VC_PRODUCT_RAIL = 'flex-none w-full h-12 grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[var(--space-4)]';
export const VC_PRODUCT_RAIL_OPEN = 'size-full min-h-0 rounded-[5px]!';
export const VC_COMPARE_PLACEHOLDER = [
  'size-full flex flex-col items-center justify-center gap-[var(--space-8)]',
  'p-[var(--space-12)] box-border text-[color:var(--text-desc)] text-xs leading-[18px] text-center',
].join(' ');
/** data-state=generating / failed 挂在 placeholder 自身 */
export const VC_COMPARE_PLACEHOLDER_STATE = [
  'data-[state=generating]:text-[color:var(--brand)]!',
  'data-[state=generating]:bg-[linear-gradient(100deg,var(--brand-bg)_20%,var(--card-bg)_40%,var(--brand-bg)_60%)]',
  'data-[state=generating]:bg-[length:200%_100%]',
  'data-[state=generating]:animate-[fc-result-shimmer_1.4s_ease-in-out_infinite]',
  'data-[state=failed]:text-[color:var(--danger-soft-text)]! data-[state=failed]:bg-[var(--danger-soft-bg)]!',
  'motion-reduce:animate-none',
].join(' ');
export const VC_SOURCE_COUNT = [
  'absolute top-[7px] right-[7px] z-2 px-px py-0.5 rounded-[var(--radius-pill)]',
  'bg-[var(--media-overlay-label-strong)] text-[color:var(--card-bg)] text-xs leading-[18px] pointer-events-none',
].join(' ');
/** data-slot=float-actions 挂在浮层容器；hover 源为 group/media */
export const VC_FLOAT_ACTIONS = [
  'absolute right-[7px] bottom-[7px] z-2 flex gap-[var(--space-4)]',
  'opacity-0 translate-y-[3px] transition-[opacity,transform] duration-150 ease-out',
  'group-hover/media:opacity-100 group-hover/media:translate-y-0',
  'group-focus-within/media:opacity-100 group-focus-within/media:translate-y-0',
  /* 无 hover 能力的设备（触屏）直接显示：`max-[hover:none]` 是非法媒体查询，
     会产出 `@media (width < hover:none)` 并让 lightningcss 构建失败。 */
  '[@media(hover:none)]:opacity-100 [@media(hover:none)]:translate-y-0',
  'motion-reduce:transition-none',
].join(' ');
export const VC_FLOAT_ACTION_BTN = [
  'size-[26px] inline-grid place-items-center p-0 rounded-[7px]',
  'border border-[var(--media-action-border)] bg-[var(--media-overlay-bg)]',
  'text-[color:var(--card-bg)] cursor-pointer [backdrop-filter:blur(6px)]',
  'hover:bg-[var(--brand)]',
].join(' ');
export const VC_COMPARE_CAPTION = 'min-w-0 flex items-start gap-[7px]';
export const VC_COMPARE_STEP = [
  'flex-none size-[18px] inline-grid place-items-center mt-px rounded-full',
  'bg-[var(--surface)] text-[color:var(--text-body)] text-xs font-bold leading-[18px]',
  'max-[640px]:size-4 max-[640px]:leading-4',
].join(' ');
export const VC_COMPARE_STEP_STATE = [
  'group-data-[variant=reference]/card:bg-[var(--brand-bg)]!',
  'group-data-[variant=reference]/card:text-[color:var(--brand)]!',
  'group-data-[variant=output]/card:bg-[var(--brand)]!',
  'group-data-[variant=output]/card:text-[color:var(--card-bg)]!',
].join(' ');
export const VC_COMPARE_CAPTION_TEXT = 'min-w-0 flex flex-col';
export const VC_COMPARE_CAPTION_STRONG = 'text-[color:var(--wb-text)] text-xs font-semibold leading-[18px]';

export const VC_SPIN = 'animate-[vc-spin_0.9s_linear_infinite] motion-reduce:animate-none';
export const VC_RESULT_EMPTY = 'flex-1 border-0!';

/* ── 功能示例 ── */
export const VC_DEMO_CASES = [
  'grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[var(--space-8)]',
  'max-[1200px]:grid-cols-[repeat(3,minmax(0,1fr))] max-[640px]:grid-cols-[repeat(2,minmax(0,1fr))]',
  'max-[480px]:grid-cols-1',
].join(' ');
export const VC_DEMO_CASE_IMG = 'block w-full aspect-[3/4] object-cover rounded-[var(--radius-control)] bg-[var(--surface)]';

/* ── 共享骨架覆盖（pk-*，带 !） ── */
export const VC_WORKSPACE = [
  'box-border grid h-[calc(100vh_-_var(--workspace-topbar-height))]! min-h-[620px]!',
  'grid-cols-[432px_minmax(0,1fr)]! grid-rows-[minmax(0,1fr)]! items-start! gap-[var(--space-16)]!',
  'max-[900px]:h-auto! max-[900px]:min-h-0! max-[900px]:grid-cols-1! max-[900px]:grid-rows-[auto]!',
].join(' ');
export const VC_INPUT_PANE = [
  'flex h-full! w-[432px]! min-h-0! min-w-0! flex-col gap-0!',
  'max-[900px]:h-auto! max-[900px]:w-full! max-[900px]:min-h-[auto]!',
].join(' ');
export const VC_FORM_CARD = 'flex h-full! min-h-0! flex-col max-[900px]:h-auto!';
export const VC_FORM_SCROLL = [
  'relative grid min-h-0! flex-1! content-start gap-[var(--space-10)]! overflow-y-auto!',
  'max-[900px]:h-auto! max-[900px]:overflow-visible!',
].join(' ');
export const VC_RESULT_PANE = 'flex h-full! min-h-0! min-w-0! flex-col max-[900px]:h-auto! max-[900px]:min-h-[480px]!';
export const VC_RESULT_BODY = [
  'flex flex-1! min-h-0! flex-col gap-[var(--space-16)]!',
  'rounded-[var(--radius-panel)]! bg-[var(--card-bg)]! p-[var(--space-16)]!',
].join(' ');
export const VC_DESC_EDITOR = 'relative';
export const VC_DESC_EDITOR_TEXTAREA = [
  'block h-20! w-full! resize-none! rounded-[var(--radius-tag)]! border! border-[var(--border)]!',
  'p-[5px_36px_5px_var(--space-12)]! font-[inherit]! text-sm! leading-[22px]! text-[color:var(--wb-text)]!',
  'bg-[var(--card-bg)]! outline-none! focus:border-[var(--brand-light)]!',
  '[&::placeholder]:text-[color:var(--placeholder-text)]',
].join(' ');
export const VC_DESC_EXPAND = [
  'absolute top-2 right-2 grid size-7 place-items-center p-0 cursor-pointer',
  'rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)]',
  'text-[color:var(--text-desc)] hover:border-[var(--brand-light)] hover:text-[color:var(--brand)]',
].join(' ');
export const VC_SUBMIT_NOTICE = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)] px-[var(--space-10)] py-[var(--space-6)]',
  'leading-5 text-[color:var(--warn-text)]',
].join(' ');
