/**
 * 我的作品页的骨架与卡片类串 —— 原 `./style.css`（1103 行）逐条转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：页面不再有样式表，`.my-works-*` / `.my-work-*` 选择器
 * 改为本文件常量；e2e 一律按 `data-testid` 查询，不追类名。
 *
 * 页面根用负边距逃出 `.app-content` 的内边距（四档与 `AppLayout.css` 的
 * padding 逐值对应：24/24/32 → 16/16/24 → 14/12/20 → 12/10/16），
 * 因此 `AppLayout.css` 不再为 `.my-works-page` 单独声明逃逸规则。
 *
 * 断点：`max-[901px]:` 不用 —— 本页按 `max-[900px]:`（= ≤900 闭区间）书写，
 * 与 `AppLayout.css` 的 `(max-width: 900px)` 逐字一致，见
 * docs/design/standards/responsive-layout.md §1.2。
 */

/* ── 页面根与页头 ──────────────────────────────────────────────────── */
export const WS_PAGE =
  'box-border flex w-auto -mx-6 -mt-6 -mb-8 min-h-[calc(100vh_-_64px)] flex-col p-6 pb-14 max-[900px]:-mx-4 max-[900px]:-mt-4 max-[900px]:-mb-6 max-[900px]:p-4 max-[900px]:pb-[52px] max-[640px]:-mx-3 max-[640px]:-mt-[14px] max-[640px]:-mb-5 max-[480px]:-mx-2.5 max-[480px]:-mt-3 max-[480px]:-mb-4';

export const WS_HEAD = 'mb-[18px] flex items-start justify-between gap-4';

export const WS_HEADING = 'flex min-w-0 flex-col gap-1.5';

/** L2 页面标题：桌面 28/40，≤900 28/35，≤640 24/32（responsive-layout.md §3.1） */
export const WS_HEADING_H1 =
  'm-0 text-[28px] leading-10 font-bold text-[color:var(--text-strong)] max-[900px]:text-[28px] max-[900px]:leading-[35px] max-[640px]:text-[24px] max-[640px]:leading-8';

export const WS_HEADING_SUB = 'm-0 text-[13px] leading-5 text-[color:var(--text-muted)]';

export const WS_REFRESH =
  'inline-flex h-[34px] flex-none cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-3 text-[13px] text-[color:var(--text-body)] transition-[border-color,color] hover:border-[var(--border-hover)] hover:text-[color:var(--brand)] disabled:cursor-not-allowed disabled:border-[var(--border)] disabled:bg-[var(--surface-tint)] disabled:text-[color:var(--text-desc)]';

export const WS_REFRESH_SPINNER = 'text-[color:var(--brand)] animate-spin';

export const WS_TABS = 'mb-4 flex items-center gap-6 border-b border-[var(--border)]';

export const WS_TAB =
  'relative cursor-pointer border-0 bg-transparent px-0 pt-0 pb-3 text-sm font-semibold text-[color:var(--text-desc)] transition-colors hover:text-[color:var(--text-body)] aria-selected:text-[color:var(--brand)] aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:-bottom-px aria-selected:after:h-0.5 aria-selected:after:rounded-[2px] aria-selected:after:bg-[var(--brand)]';

/* ── 工具栏与筛选器 ────────────────────────────────────────────────── */
export const WS_TOOLBAR =
  'relative flex flex-wrap items-center gap-2 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--card-bg)] px-3 py-2.5 max-[640px]:gap-2.5 max-[640px]:px-[14px] max-[640px]:py-3';

export const WS_FILTER_WRAP = 'relative min-w-0 max-[640px]:flex-[1_1_calc(50%_-_5px)]';

const WS_FILTER_TRIGGER_BASE =
  'inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-[13px] whitespace-nowrap transition-[border-color,color,background] max-[640px]:w-full max-[640px]:justify-between';

export const WS_FILTER_TRIGGER = `${WS_FILTER_TRIGGER_BASE} border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)] hover:border-[var(--border-hover)] hover:text-[color:var(--text-strong)]`;

/** 展开或已有筛选值：品牌色描边 + 淡底 */
export const WS_FILTER_TRIGGER_ACTIVE = `${WS_FILTER_TRIGGER_BASE} border-[var(--brand)] bg-[var(--brand-bg)] text-[color:var(--brand)]`;

export const WS_FILTER_BADGE =
  'h-[18px] min-w-[18px] rounded-[var(--radius-pill)] bg-[var(--brand)] px-[5px] text-center text-xs leading-[18px] text-[color:var(--on-brand)]';

const WS_FILTER_POPOVER_BASE =
  'absolute top-[calc(100%_+_8px)] left-0 z-30 flex flex-col gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-[14px] shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] max-[640px]:fixed max-[640px]:top-auto max-[640px]:right-auto max-[640px]:bottom-[calc(16px_+_env(safe-area-inset-bottom,0px))] max-[640px]:left-1/2 max-[640px]:max-h-[min(70vh,540px)] max-[640px]:w-[min(342px,calc(100vw_-_24px))] max-[640px]:-translate-x-1/2 max-[640px]:overflow-y-auto';

export const WS_BUSINESS_POPOVER = `${WS_FILTER_POPOVER_BASE} w-[330px]`;
export const WS_DATE_POPOVER = `${WS_FILTER_POPOVER_BASE} w-[308px]`;
export const WS_STATUS_POPOVER = `${WS_FILTER_POPOVER_BASE} w-[214px]`;
export const WS_TASK_POPOVER = `${WS_FILTER_POPOVER_BASE} w-[318px]`;

export const WS_POPOVER_HEAD = 'flex min-h-5 items-baseline justify-between gap-3 [&_strong]:text-[13px] [&_strong]:font-semibold [&_strong]:text-[color:var(--text-strong)] [&_span]:text-xs [&_span]:text-[color:var(--text-desc)]';

export const WS_BUSINESS_ALL =
  'flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border-0 bg-transparent px-2.5 text-[13px] text-[color:var(--text-body)]';

export const WS_BUSINESS_ALL_SELECTED = 'bg-[var(--brand-bg)] text-[color:var(--brand)]';

export const WS_CHECKBOX =
  'grid size-3.5 shrink-0 place-items-center rounded-[var(--radius-tag)] border border-[var(--border-hover)] bg-[var(--card-bg)] text-[color:var(--on-brand)]';

export const WS_CHECKBOX_ON = 'border-[var(--brand)] bg-[var(--brand)]';

export const WS_OPTION_GROUP = 'flex flex-col gap-2';

export const WS_OPTION_GROUP_TITLE = 'text-xs font-semibold text-[color:var(--text-desc)]';

export const WS_OPTION_CHIPS = 'flex flex-wrap gap-2';

const WS_OPTION_CHIP_BASE =
  'h-[30px] cursor-pointer rounded-[var(--radius-pill)] border px-3 text-xs transition-[border-color,color,background]';

export const WS_OPTION_CHIP = `${WS_OPTION_CHIP_BASE} border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[color:var(--text-body)]`;

export const WS_OPTION_CHIP_SELECTED = `${WS_OPTION_CHIP_BASE} border-[var(--brand)] bg-[var(--brand-bg)] text-[color:var(--brand)]`;

export const WS_CUSTOM_DATE =
  'flex flex-col gap-2 border-t border-[var(--border-row)] pt-3';

export const WS_CUSTOM_DATE_LABEL = 'text-xs text-[color:var(--text-body)]';

export const WS_DATE_FIELDS =
  'flex items-center gap-2 text-xs text-[color:var(--text-desc)] max-[640px]:flex-wrap [&_input]:h-8 [&_input]:flex-1 [&_input]:rounded-[var(--radius-control)] [&_input]:border [&_input]:border-[var(--border)] [&_input]:bg-[var(--card-bg)] [&_input]:px-2 [&_input]:font-[inherit] [&_input]:text-xs [&_input]:text-[color:var(--text-body)] [&_input:focus]:border-[var(--brand)] [&_input:focus]:shadow-[0_0_0_3px_var(--brand-bg)] [&_input:focus]:outline-none max-[640px]:[&_input]:min-w-0';

export const WS_CUSTOM_DATE_HINT = 'text-xs text-[color:var(--text-desc)]';

export const WS_TASK_SEARCH =
  'flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border)] px-2.5 text-[color:var(--text-desc)] [&_input]:min-w-0 [&_input]:flex-1 [&_input]:border-0 [&_input]:bg-transparent [&_input]:font-[inherit] [&_input]:text-[13px] [&_input]:text-[color:var(--text-body)] [&_input]:outline-none';

export const WS_TASK_LIST = 'flex max-h-[220px] flex-col gap-0.5 overflow-y-auto [&_small]:text-[color:var(--text-desc)]';

const WS_TASK_ITEM_BASE =
  'flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] border-0 bg-transparent px-2.5 py-[7px] text-xs leading-[1.4] text-[color:var(--text-body)] hover:bg-[var(--surface-tint)]';

export const WS_TASK_ITEM = WS_TASK_ITEM_BASE;

export const WS_TASK_ITEM_SELECTED = 'bg-[var(--brand-bg)] text-[color:var(--brand)]';

export const WS_TASK_EMPTY = 'p-3 text-center text-xs text-[color:var(--text-desc)]';

export const WS_FILTER_CLEAR =
  'h-[34px] cursor-pointer border-0 bg-transparent px-2 text-[13px] text-[color:var(--text-muted)] hover:text-[color:var(--brand)] max-[640px]:w-full max-[640px]:px-1 max-[640px]:text-left';

export const WS_DOWNLOAD =
  'ml-auto inline-flex h-[34px] cursor-pointer items-center gap-[7px] rounded-[var(--radius-control)] border border-transparent bg-[var(--brand)] px-[14px] text-[13px] font-medium text-[color:var(--on-brand)] transition-colors hover:not-disabled:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:border-[var(--border)] disabled:bg-[var(--surface)] disabled:text-[color:var(--text-desc)] max-[640px]:ml-0 max-[640px]:w-full max-[640px]:justify-center';

/* ── 多选操作条 / 计数行 ──────────────────────────────────────────── */
export const WS_SELECTION_BAR =
  'mt-3 flex items-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand-bg)] py-2 pr-2 pl-[14px] text-[13px] text-[color:var(--brand-hover)] [&>span:first-child]:mr-auto [&_button]:inline-flex [&_button]:h-7 [&_button]:cursor-pointer [&_button]:items-center [&_button]:gap-[5px] [&_button]:rounded-[var(--radius-control)] [&_button]:border-0 [&_button]:bg-[var(--brand)] [&_button]:px-3 [&_button]:text-xs [&_button]:text-[color:var(--on-brand)] [&_button:disabled]:cursor-not-allowed [&_button:disabled]:bg-[var(--border)] [&_button:disabled]:text-[color:var(--text-desc)] max-[640px]:flex-wrap max-[640px]:[&>span:first-child]:mr-0 max-[640px]:[&>span:first-child]:w-full';

export const WS_SELECTION_EXIT =
  'bg-transparent! text-[color:var(--brand-hover)]! hover:bg-[var(--card-bg)]!';

export const WS_COUNT_ROW =
  'mt-4 mb-3 flex items-center gap-3 text-[13px] text-[color:var(--text-body)] max-[640px]:flex-wrap max-[640px]:gap-y-1.5';

export const WS_COUNT_EXTRA = 'ml-1.5 text-xs not-italic text-[color:var(--text-desc)]';

export const WS_SORT_LABEL = 'ml-auto text-xs whitespace-nowrap text-[color:var(--text-desc)]';

/* ── 网格与卡片 ────────────────────────────────────────────────────── */
export const WS_GRID =
  'grid grid-cols-[repeat(var(--works-columns,5),minmax(0,1fr))] items-start gap-4 max-[640px]:gap-2';

export const WS_COLUMN = 'flex min-w-0 flex-col gap-4 max-[640px]:gap-2';

const WK_CARD_BASE =
  'group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border bg-[var(--card-bg)] transition-[border-color,box-shadow]';

export const WK_CARD = `${WK_CARD_BASE} border-[var(--border)] hover:border-[var(--border-hover)] hover:shadow-card`;

export const WK_CARD_SELECTED = `${WK_CARD_BASE} border-[var(--brand)] shadow-[0_0_0_2px_var(--brand-bg)]`;

export const WK_MEDIA =
  'relative block w-full bg-[var(--surface)] [&_.result-media-aigc]:relative [&_.result-media-aigc]:block [&_video]:block [&_video]:h-full [&_video]:max-h-[360px] [&_video]:w-full [&_video]:bg-[var(--text-strong)] [&_video]:object-contain';

/** 视频：16:9 留黑边，不裁画面 */
export const WK_MEDIA_VIDEO = 'aspect-video';

export const WK_IMAGE_BUTTON =
  'group/img relative block aspect-square min-h-[120px] w-full cursor-pointer overflow-hidden border-0 bg-[linear-gradient(100deg,var(--surface)_20%,var(--border-row)_40%,var(--surface)_60%)] bg-[length:200%_100%] p-0 animate-[works-shimmer_1.4s_ease-in-out_infinite]';

export const WK_IMAGE_BUTTON_LOADED = 'bg-[var(--surface)]! animate-none!';

export const WK_IMAGE_BUTTON_FAILED = 'cursor-pointer bg-[var(--surface)]! animate-none!';

export const WK_IMAGE = 'block size-full object-contain opacity-0 transition-opacity duration-[220ms]';

export const WK_IMAGE_LOADED = 'opacity-100!';

export const WK_IMAGE_FAILED =
  'absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--surface)] text-xs text-[color:var(--text-desc)] group-hover/img:bg-[var(--brand-bg)] group-hover/img:text-[color:var(--brand)]';

export const WK_PLACEHOLDER =
  'flex aspect-square w-full flex-col items-center justify-center gap-2 p-4 text-center leading-normal text-[color:var(--text-muted)] [&_small]:max-w-full [&_small]:text-xs [&_small]:text-[color:var(--text-desc)] [&_strong]:text-[13px] [&_strong]:font-semibold [&_strong]:text-[color:var(--text-body)]';

export const WK_PLACEHOLDER_VIDEO = 'aspect-video';

export const WK_PLACEHOLDER_RETRY =
  'mt-0.5 inline-flex h-7 cursor-pointer items-center justify-center gap-[5px] rounded-[var(--radius-control)] border border-[var(--brand-light)] bg-[var(--brand-bg)] px-3 text-xs text-[color:var(--brand-hover)] hover:border-[var(--brand)] hover:text-[color:var(--brand)] disabled:cursor-not-allowed disabled:opacity-70';

/** 卡片 hover / 聚焦浮层：默认透明且不接收点击，只有里面的操作按钮可点 */
export const WK_HOVER_ACTIONS =
  'pointer-events-none absolute inset-0 z-[6] flex flex-col justify-between p-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100';

/** 无产出的占位卡：触屏上隐藏「再来一张」，操作靠底 */
export const WK_HOVER_ACTIONS_PLACEHOLDER = '[@media(hover:none)]:justify-end';

/** 视频卡：操作收到顶部一行，避免压住原生播放控件 */
export const WK_HOVER_ACTIONS_VIDEO =
  'flex-row! items-start! justify-end! gap-2! inset-[8px_8px_auto_auto]! p-0!';

export const WK_HOVER_TOP = 'pointer-events-none flex gap-1.5 [@media(hover:none)]:hidden';

export const WK_HOVER_BOTTOM = 'pointer-events-none mt-auto flex justify-end gap-1.5';

export const WK_HOVER_BOTTOM_VIDEO = 'mt-0!';

const WK_ACTION_BASE =
  'pointer-events-auto inline-flex h-[26px] cursor-pointer items-center gap-[5px] rounded-[var(--radius-pill)] bg-[rgba(255,255,255,0.94)] px-[9px] text-xs whitespace-nowrap text-[color:var(--text-body)] no-underline shadow-[0_1px_4px_rgba(15,23,42,0.16)] hover:bg-[var(--card-bg)] hover:text-[color:var(--brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]';

export const WK_ACTION = WK_ACTION_BASE;

export const WK_ACTION_DANGER = 'hover:text-[color:var(--danger-text)]!';

export const WK_CHECK = 'absolute top-2 right-2 z-[8] cursor-pointer';

export const WK_CHECK_INPUT = 'peer absolute size-0 opacity-0';

export const WK_CHECK_SPAN =
  'grid size-[18px] place-items-center rounded-[5px] border border-[rgba(23,26,43,0.14)] bg-[rgba(255,255,255,0.74)] text-[color:var(--on-brand)] backdrop-blur-[2px] transition-[background,border-color] group-hover:border-[rgba(23,26,43,0.22)] group-hover:bg-[rgba(255,255,255,0.96)] hover:border-[rgba(23,26,43,0.22)] hover:bg-[rgba(255,255,255,0.96)] peer-checked:border-[var(--brand)] peer-checked:bg-[var(--brand)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--brand)] group-hover:peer-checked:border-[var(--brand)] group-hover:peer-checked:bg-[var(--brand)]';

export const WK_CAPTION =
  'pointer-events-none flex flex-col gap-0.5 border-t border-[var(--border-row)] bg-[var(--card-bg)] px-2.5 pt-2 pb-[9px]';

export const WK_CAPTION_NAME =
  'overflow-hidden text-[13px] leading-[18px] font-medium text-ellipsis whitespace-nowrap text-[color:var(--text-strong)]';

export const WK_CAPTION_TIME =
  'overflow-hidden text-xs leading-4 text-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

/* ── 加载更多 / 空态 ──────────────────────────────────────────────── */
export const WS_LOAD_MORE =
  'mt-[14px] flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] text-[13px] text-[color:var(--text-muted)] transition-[border-color,color] hover:border-[var(--border-hover)] hover:text-[color:var(--brand)]';

export const WS_EMPTY =
  'flex min-h-[300px] flex-col items-center justify-center gap-2.5 px-6 py-12 text-center text-[color:var(--text-muted)] [&_h2]:m-0 [&_h2]:text-[15px] [&_h2]:leading-[22px] [&_h2]:font-semibold [&_h2]:text-[color:var(--text-strong)] [&_p]:m-0 [&_p]:max-w-[420px] [&_p]:text-[13px] [&_p]:leading-5 [&_p]:text-[color:var(--text-muted)] [&_svg]:text-[color:var(--text-desc)] [&_svg]:opacity-60';

export const WS_EMPTY_ACTION =
  'mt-1.5 inline-flex h-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border-0 bg-[var(--brand)] px-5 text-[13px] font-medium text-[color:var(--on-brand)] no-underline transition-colors hover:bg-[var(--brand-hover)]';
