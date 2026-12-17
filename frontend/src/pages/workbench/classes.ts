/**
 * 工作台的骨架与卡片类串 —— 原 `./style.css`（1430 行）逐条转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：页面不再有 `.css` 文件，`.wb-*` 选择器改为本文件常量。
 * 原样式表里大量「第一套规则 + 覆盖层」的重复（线上实拍对拍遗留）已合并为单份，
 * 响应式断点按 docs/design/standards/responsive-layout.md §4.1 阶梯：
 * 工具导航图文列表 2 → 1（≤900），间距 16 / 12。
 *
 * 页面根用负边距逃出 `.app-content` 的内边距（与 landing / 我的作品同一套四档值），
 * 因此不需要 `:has(> .workbench-content)` 这条父选择器规则。
 */

/* ── 页面根 ─────────────────────────────────────────────────────────── */
export const WB_CONTENT =
  'box-border w-full p-6 pb-8 text-base text-[color:var(--wb-text)] max-[900px]:p-4 max-[900px]:pb-6 max-[640px]:p-[14px_12px_20px] max-[480px]:p-[12px_10px_16px]';

/* ── Hero ───────────────────────────────────────────────────────────── */
export const WB_BANNER =
  'relative mb-4 flex h-[212px] items-center justify-between gap-6 overflow-hidden rounded-[var(--radius-panel)] bg-[linear-gradient(90deg,var(--hero-grad-1)_0%,var(--hero-grad-2)_55%,var(--hero-grad-3)_100%)] px-[100px] max-[1200px]:px-12 max-[900px]:h-[180px] max-[900px]:px-12 max-[640px]:h-40 max-[640px]:px-5 max-[640px]:py-[18px]';

export const WB_HERO_TEXT = 'relative z-1 max-w-[476px]';

export const WB_HERO_TITLE =
  'm-0 mb-6 text-[32px] leading-5 font-medium tracking-[0.2px] text-[color:var(--wb-text-hero)] max-[640px]:max-w-[220px] max-[640px]:text-xl max-[640px]:leading-7';

export const WB_HERO_SUB =
  'm-0 mt-6 text-[17px] leading-[31px] text-[color:var(--text-muted)] max-[640px]:mt-3 max-[640px]:max-w-[230px] max-[640px]:text-xs max-[640px]:leading-5';

/* ── 工具导航列表 ───────────────────────────────────────────────────── */
export const WB_TOOL_SECTION = 'mb-4 flex flex-col gap-8';

export const WB_TOOL_GROUP = 'flex flex-col gap-3';

export const WB_TOOL_GROUP_HEAD = 'flex flex-wrap items-baseline gap-x-3 gap-y-1';

export const WB_TOOL_GROUP_LABEL =
  'm-0 text-base leading-6 font-semibold text-[color:var(--text-strong)]';

export const WB_TOOL_GROUP_DESC = 'text-xs leading-5 text-[color:var(--text-desc)]';

export const WB_TOOL_GRID =
  'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4 max-[900px]:grid-cols-1 max-[640px]:gap-3';

export const WB_TOOL_CARD =
  'group flex w-full min-w-0 cursor-pointer items-center gap-4 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3 text-left font-[inherit] text-[color:var(--wb-text)] no-underline transition-[box-shadow,border-color] duration-150 ease-out hover:not-disabled:border-[var(--border-brand)] hover:not-disabled:shadow-[var(--shadow-2)] disabled:cursor-not-allowed disabled:opacity-60 [&:hover:not(:disabled)_img]:scale-[1.04] [&:hover:not(:disabled)_strong]:text-[color:var(--brand)] max-[640px]:gap-3';

export const WB_TOOL_THUMB =
  'grid h-[104px] w-[168px] flex-[0_0_168px] place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--wb-visual-bg)] text-[color:var(--text-desc)] max-[640px]:h-[88px] max-[640px]:w-[132px] max-[640px]:flex-[0_0_132px] [&_img]:block [&_img]:size-full [&_img]:object-cover [&_img]:transition-transform [&_img]:duration-[250ms]';

export const WB_TOOL_VISUAL_EMPTY = 'bg-[var(--wb-visual-empty)]';

export const WB_TOOL_ICON =
  'grid size-7 flex-[0_0_28px] place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--surface)] [&_img]:size-full [&_img]:object-contain';

export const WB_TOOL_COPY = 'flex min-w-0 flex-1 flex-col justify-center gap-2';

export const WB_TOOL_TITLE =
  'flex min-w-0 items-center gap-2 [&_strong]:min-w-0 [&_strong]:overflow-hidden [&_strong]:text-sm [&_strong]:leading-5 [&_strong]:font-semibold [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[color:var(--text-strong)] [&_strong]:transition-colors [&_strong]:duration-[250ms]';

export const WB_TOOL_TITLE_EM =
  'flex-none rounded-[var(--radius-control)] bg-[var(--wb-badge-bg)] px-1 py-px text-xs leading-[14px] font-medium text-[color:var(--card-bg)] not-italic';

export const WB_TOOL_DESC =
  'block overflow-hidden text-xs leading-5 text-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

/* ── 数据区 ─────────────────────────────────────────────────────────── */
export const WB_DATA_LAYOUT =
  'my-4 grid grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] gap-4 max-[900px]:mt-4 max-[900px]:grid-cols-1';

export const WB_PANEL =
  'flex min-h-[268px] flex-col rounded-[var(--radius-card)] bg-[var(--card-bg)] p-6 max-[640px]:min-h-[252px] max-[640px]:p-4';

export const WB_PANEL_RECENT = 'rounded-[var(--radius-panel)]';

export const WB_PANEL_TITLE =
  'mb-4 flex items-center justify-between gap-3 [&_strong]:text-base [&_strong]:leading-[22px] [&_strong]:font-semibold [&_strong]:text-[color:var(--wb-text)] [&_a]:inline-flex [&_a]:cursor-pointer [&_a]:items-center [&_a]:gap-[3px] [&_a]:border-0 [&_a]:bg-transparent [&_a]:p-0 [&_a]:text-xs [&_a]:text-[color:var(--text-muted)] [&_a]:no-underline';

export const WB_PANEL_LINK =
  'inline-flex cursor-pointer items-center gap-[3px] border-0 bg-transparent p-0 text-xs text-[color:var(--wb-text-muted)] hover:text-[color:var(--wb-brand)]';

export const WB_USER =
  'my-5 flex items-center gap-3 text-sm text-[color:var(--wb-text)]';

export const WB_AVATAR =
  'grid size-9 place-items-center overflow-hidden rounded-full bg-[var(--wb-surface-warning)] text-base font-semibold text-[color:var(--card-bg)]';

export const WB_ACCOUNT_METRICS =
  'grid grid-cols-[1fr_1fr_1.35fr] gap-4 max-[900px]:grid-cols-[1fr_1fr] max-[900px]:gap-3 max-[640px]:grid-cols-[1fr_1fr] max-[640px]:gap-2 max-[480px]:grid-cols-1 max-[480px]:gap-2 [&>div]:min-w-0 [&>div]:rounded-[var(--radius-control)] [&>div]:bg-[var(--surface)] [&>div]:px-6 [&>div]:py-5 [&_span]:block [&_span]:text-[13px] [&_span]:leading-[18px] [&_span]:text-[color:var(--text-muted)] [&_b]:my-2 [&_b]:block [&_b]:text-[22px] [&_b]:leading-[27px] [&_b]:font-semibold [&_b]:text-[color:var(--wb-text)]';

export const WB_FLOW_HEAD =
  'my-6 mt-6 mb-3 flex items-center justify-between gap-3 text-sm [&_strong]:text-base [&_strong]:leading-[22px] [&_strong]:font-semibold [&_strong]:text-[color:var(--wb-text)] [&_a]:inline-flex [&_a]:cursor-pointer [&_a]:items-center [&_a]:gap-[3px] [&_a]:border-0 [&_a]:bg-transparent [&_a]:p-0 [&_a]:text-xs [&_a]:text-[color:var(--text-muted)] [&_a]:no-underline';

export const WB_FLOW_TABLE_WRAP = 'overflow-x-auto';

export const WB_TABLE = 'w-full border-collapse text-xs whitespace-nowrap';

export const WB_TH =
  'bg-[var(--surface)] px-3 py-[9px] text-left font-medium text-[color:var(--wb-text-body)]';

export const WB_TD =
  'border-b border-[var(--border-row)] px-3 py-[9px] text-[color:var(--wb-text-body)]';

export const WB_TABLE_EMPTY =
  'border-b-0 px-3 py-[18px] text-center text-[color:var(--wb-text-muted)]';

export const WB_FLOW_TYPE =
  'inline-block rounded-[var(--radius-tag)] px-[7px] py-0.5 text-xs leading-[15px]';

export const WB_FLOW_TYPE_EXPENSE =
  'bg-[var(--border-soft)] text-[color:var(--wb-flow-expense-fg)]';

/* ── 登录引导 ───────────────────────────────────────────────────────── */
export const WB_LOGIN_PROMPT =
  'grid min-h-[220px] place-items-center content-center justify-items-center gap-4 text-center [&_p]:m-0 [&_p]:text-sm [&_p]:text-[color:var(--text-muted)] [&_button]:cursor-pointer [&_button]:rounded-md [&_button]:border-0 [&_button]:bg-[var(--wb-flow-income-fg)] [&_button]:px-4 [&_button]:py-2 [&_button]:text-[color:var(--card-bg)]';

/* ── 最近任务 ───────────────────────────────────────────────────────── */
export const WB_JOBS_LIST = 'mt-6 flex flex-col gap-6 max-[640px]:mt-4 max-[640px]:gap-4';

export const WB_JOB =
  'group flex h-20 w-full cursor-pointer items-center gap-4 border-0 bg-transparent p-0 text-left text-[color:var(--wb-text)] no-underline hover:bg-[var(--wb-surface-brand)] max-[640px]:h-16 max-[640px]:gap-3 [&:hover_.wb-job-name]:text-[color:var(--wb-brand)] [&:hover_*]:text-inherit';

export const WB_JOB_THUMB =
  'grid size-20 flex-[0_0_80px] place-items-center overflow-hidden rounded-[var(--radius-control)] bg-[var(--wb-thumb-bg)] text-[color:var(--wb-thumb-fg)] max-[640px]:size-16 max-[640px]:flex-[0_0_64px] max-[640px]:rounded-[7px] [&_img]:block [&_img]:size-full [&_img]:object-cover';

export const WB_JOB_COPY = 'min-w-0 flex-1';

export const WB_JOB_NAME =
  'block overflow-hidden text-sm leading-4 text-ellipsis whitespace-nowrap text-[color:var(--wb-text-strong)]';

export const WB_JOB_TIME =
  'mt-2 block overflow-hidden text-xs leading-5 text-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

export const WB_JOB_STATUS =
  'inline-flex w-20 flex-[0_0_80px] items-center justify-end gap-2 text-sm leading-4 text-[color:var(--wb-text-muted)] max-[640px]:hidden';

export const WB_JOB_STATUS_COMPLETED = 'text-[color:var(--wb-status-completed)]';

export const WB_JOB_STATUS_PROCESSING = 'text-[color:var(--wb-flow-income-fg)]';

export const WB_JOB_STATUS_FAILED = 'text-[color:var(--wb-status-failed)]';

export const WB_JOBS_EMPTY =
  'px-0 py-[100px] text-center text-[13px] text-[color:var(--wb-empty)]';

/* ── 数据看板 ───────────────────────────────────────────────────────── */
export const WB_DASHBOARD_HEAD =
  'flex items-center justify-between gap-3 max-[640px]:flex-col max-[640px]:items-start';

export const WB_DASHBOARD_HEAD_INNER =
  'flex items-center gap-4 max-[640px]:flex-col max-[640px]:items-start';

export const WB_DASHBOARD_CHIP =
  'inline-flex items-center rounded-[14px] border border-[var(--border)] px-3 py-[7px] text-xs text-[color:var(--text-muted)]';

export const WB_DASHBOARD_STATS =
  'mt-6 grid grid-cols-[repeat(6,minmax(0,1fr))] gap-4 max-[1200px]:grid-cols-[repeat(5,minmax(0,1fr))] max-[900px]:grid-cols-[repeat(3,minmax(0,1fr))] max-[900px]:gap-3 max-[640px]:grid-cols-[repeat(2,minmax(0,1fr))] max-[640px]:gap-2 max-[480px]:grid-cols-1 [&>div]:min-w-0 [&>div]:rounded-[var(--radius-control)] [&>div]:bg-[var(--surface)] [&>div]:p-6 max-[640px]:[&>div]:p-4 [&_span]:block [&_span]:text-[13px] [&_span]:text-[color:var(--wb-text-body)] [&_b]:mt-3 [&_b]:block [&_b]:text-[22px] [&_b]:font-semibold [&_b]:text-[color:var(--wb-text)]';

export const WB_CHART_TITLE =
  'mt-6 mb-3 text-[13px] text-[color:var(--wb-text)]';

export const WB_TREND_CHART =
  'flex h-[210px] w-full items-end gap-3';

export const WB_TREND_COL =
  'flex h-full flex-1 flex-col items-center justify-end gap-1.5';

export const WB_TREND_COUNT = 'text-xs text-[color:var(--wb-text-muted)]';

export const WB_TREND_BAR_WRAP = 'flex w-full flex-1 items-end justify-center';

export const WB_TREND_BAR =
  'w-3/5 min-h-0.5 rounded-t-[4px] bg-[var(--wb-brand)]';

export const WB_TREND_DATE = 'text-xs text-[color:var(--text-desc)]';
