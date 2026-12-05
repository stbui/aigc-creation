/**
 * AI 带货图文页的骨架与模板卡类串 —— 原 `./style.css`（760 行）逐条转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：页面不再有 `.css` 文件，`.sc-*` 选择器改为本文件常量。
 * 老样式表里对共享骨架（`.pk-section` / `.pk-form-grid` / 设置与提交组件 /
 * `[data-slot='output-tab-panel']`）的覆盖也用类串表达，不再依赖「页面 CSS 压过
 * 未分层全局规则」的隐式顺序。
 *
 * 断点：`max-[901px]:`（= ≤900 闭区间）、`max-[1201px]:`（= ≤1200），
 * 见 docs/design/standards/responsive-layout.md §1.2。
 */

/* ── 工作区两栏 ─────────────────────────────────────────────────────── */
export const SC_WORKSPACE =
  'box-border grid h-[calc(100vh_-_var(--workspace-topbar-height))] min-h-[620px] w-full grid-cols-[432px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] items-stretch gap-4 p-4 pl-6 max-[901px]:mx-0 max-[901px]:mt-0 max-[901px]:mb-0 max-[901px]:h-auto max-[901px]:min-h-[calc(100vh_-_var(--workspace-topbar-height))] max-[901px]:grid-cols-[minmax(0,1fr)] max-[901px]:grid-rows-[auto_auto] max-[901px]:px-4 max-[901px]:pt-3 max-[901px]:pb-4';

export const SC_INPUT_PANE =
  'flex h-full min-h-0 min-w-0 flex-col gap-2.5 max-[901px]:h-auto max-[901px]:min-h-0';

export const SC_FORM_SCROLL =
  'grid min-h-0 flex-1 content-start gap-6 overflow-y-auto max-[901px]:overflow-visible';

export const SC_SECTIONS =
  'grid min-w-0 content-start gap-6 [&_.pk-section-title]:mb-3 [&_.pk-section-title]:block [&_.pk-section-title]:text-[15px] [&_.pk-section-title]:font-bold [&_.pk-section-title]:text-[color:var(--text-strong)] [&_.pk-form-grid]:gap-x-2.5 [&_.pk-form-grid]:gap-y-3 [&_.pk-section]:gap-3';

/* ── 提交卡 ─────────────────────────────────────────────────────────── */
export const SC_FORM_FOOTER =
  'grid min-w-0 flex-none gap-2.5 rounded-[var(--radius-panel)] bg-[var(--card-bg)] px-4 pt-3.5 pb-4 [&_[data-slot=tool-submit-bar]]:gap-2.5 [&_[data-slot=tool-submit-bar]]:rounded-none [&_[data-slot=tool-submit-bar]]:border-0 [&_[data-slot=tool-submit-bar]]:bg-transparent [&_[data-slot=tool-submit-bar]]:p-0';

export const SC_TOGGLE_ROW =
  'mt-3 flex min-h-9 items-center justify-between gap-3 rounded-[var(--radius-control)] bg-[var(--surface-soft)] p-3';

export const SC_TOGGLE_ROW_PLAIN =
  'mt-0 min-h-9 rounded-none bg-transparent p-0';

export const SC_TOGGLE_COPY = 'flex min-w-0 flex-col gap-0.5';

export const SC_TOGGLE_COPY_STRONG =
  'text-sm font-medium text-[color:var(--text-strong)]';

export const SC_TOGGLE_COPY_SMALL = 'text-xs leading-[18px] text-[color:var(--text-desc)]';

export const SC_TOGGLE_LABEL = 'text-sm text-[color:var(--text-body)]';

export const SC_MODE_GRID = 'grid grid-cols-2 gap-2.5';

const SC_MODE_OPTION_BASE =
  'flex cursor-pointer flex-col items-start gap-1 rounded-[var(--radius-control)] border p-3 text-left transition-colors';

export const SC_MODE_OPTION =
  `${SC_MODE_OPTION_BASE} border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--border-hover)]`;

export const SC_MODE_OPTION_ACTIVE =
  `${SC_MODE_OPTION_BASE} border-[var(--brand)] bg-[var(--brand-bg)]`;

export const SC_MODE_OPTION_STRONG = 'text-sm font-semibold text-[color:var(--text-strong)]';

export const SC_MODE_OPTION_SMALL = 'text-xs leading-[18px] text-[color:var(--text-desc)]';

export const SC_COUNT_ROW =
  'flex items-center justify-between gap-3';

/* ── 右栏 ───────────────────────────────────────────────────────────── */
export const SC_SHOWCASE =
  'flex h-full min-h-0 min-w-0 flex-col bg-[var(--page-bg)] max-[901px]:h-auto max-[901px]:min-h-[560px]';

export const SC_CATEGORIES =
  'flex flex-wrap gap-x-5 pb-3';

const SC_CATEGORY_BASE =
  'cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-0 pt-1.5 pb-2 text-sm text-[color:var(--text-muted)] transition-colors hover:text-[color:var(--text-body)]';

export const SC_CATEGORY = SC_CATEGORY_BASE;

export const SC_CATEGORY_ACTIVE =
  'cursor-pointer border-0 border-b-2 border-[var(--brand)] bg-transparent px-0 pt-1.5 pb-2 text-sm font-semibold text-[color:var(--brand)]';

export const SC_TEMPLATE_SCROLL =
  'min-h-0 flex-1 overflow-y-auto pb-5 max-[901px]:overflow-visible max-[901px]:pb-4';

export const SC_TEMPLATE_GRID =
  'grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 max-[1201px]:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] max-[901px]:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]';

export const SC_TEMPLATE_GRID_EMPTY =
  'py-10 text-center text-sm text-[color:var(--text-desc)]';

const SC_TEMPLATE_CARD_BASE =
  'group flex flex-col rounded-[var(--radius-panel)] border bg-[var(--card-bg)] p-[7px_7px_9px] transition-[border-color,box-shadow]';

export const SC_TEMPLATE_CARD = `${SC_TEMPLATE_CARD_BASE} border-[var(--border)] hover:border-[var(--border-hover)]`;

export const SC_TEMPLATE_CARD_SELECTED =
  `${SC_TEMPLATE_CARD_BASE} border-[var(--brand)] shadow-[inset_0_0_0_1px_var(--brand)]`;

export const SC_TEMPLATE_GALLERY =
  'relative grid grid-cols-3 gap-1 overflow-hidden rounded-[var(--radius-control)] bg-[var(--surface-soft)]';

export const SC_TEMPLATE_SLOT =
  'aspect-[3/4] overflow-hidden [&_img]:block [&_img]:size-full [&_img]:object-cover';

export const SC_TEMPLATE_PREVIEW =
  'absolute top-1.5 left-1.5 flex size-7 cursor-pointer items-center justify-center rounded-md bg-[rgba(255,255,255,0.9)] text-[color:var(--text-strong)] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100';

export const SC_TEMPLATE_CONTENT =
  'flex items-end justify-between gap-2 px-px pt-2';

export const SC_TEMPLATE_DETAILS = 'flex min-w-0 flex-col gap-0.5';

export const SC_TEMPLATE_TITLE =
  'overflow-hidden text-sm font-semibold text-ellipsis whitespace-nowrap text-[color:var(--text-strong)]';

export const SC_TEMPLATE_DESC =
  'overflow-hidden text-xs text-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

/** 模板卡「选用」：默认透明，hover / focus / 选中态显示 */
export const SC_TEMPLATE_USE =
  'flex-none cursor-pointer rounded-[var(--radius-control)] border-0 bg-[var(--text-strong)] px-3 py-[5px] text-[13px] text-[color:var(--card-bg)] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100';

export const SC_TEMPLATE_USE_SELECTED =
  'flex-none cursor-pointer rounded-[var(--radius-control)] border-0 bg-[var(--brand)] px-3 py-[5px] text-[13px] text-[color:var(--card-bg)] opacity-100 transition-opacity';

/* 一组图总览弹窗 */
export const SC_TEMPLATE_GROUP =
  'grid grid-cols-[repeat(3,minmax(0,1fr))] gap-4';

export const SC_TEMPLATE_GROUP_ITEM =
  'flex cursor-zoom-in flex-col gap-2 border-0 bg-transparent p-0 [&_img]:block [&_img]:aspect-[3/4] [&_img]:w-full [&_img]:rounded-[var(--radius-card)] [&_img]:bg-[var(--surface-soft)] [&_img]:object-cover hover:[&_img]:shadow-[var(--ring-brand-strong)] [&_span]:text-center [&_span]:text-[13px] [&_span]:leading-[18px] [&_span]:text-[color:var(--text-body)]';

/* 卖点文本域 */
export const SC_COPY_EDITOR =
  '[&_textarea]:h-[116px] [&_textarea]:rounded-[var(--radius-card)] [&_textarea]:border-transparent [&_textarea]:bg-[var(--surface-soft)] [&_textarea]:px-3 [&_textarea]:py-1.5 [&_textarea]:text-[13px] [&_textarea]:leading-[22px] [&_textarea]:text-[color:var(--text-body)] [&_textarea:focus]:border-[var(--brand)]';

export const SC_COUNT_LABEL =
  'inline-flex items-baseline gap-2 text-sm text-[color:var(--text-body)]';

export const SC_COUNT_LABEL_SMALL = 'text-xs text-[color:var(--text-desc)]';

/* ── 已选模板回显 ───────────────────────────────────────────────────── */
export const SC_TEMPLATE_ECHO =
  'flex items-center gap-2.5 rounded-[var(--radius-card)] bg-[var(--surface-soft)] p-3';

export const SC_ECHO_THUMB =
  'size-[44px] h-[58px] flex-none overflow-hidden rounded-[var(--radius-tag)] bg-[var(--surface-2)] [&_img]:block [&_img]:size-full [&_img]:object-cover';

export const SC_ECHO_DETAILS = 'flex min-w-0 flex-1 flex-col gap-0.5';

export const SC_ECHO_TITLE =
  'overflow-hidden text-sm font-semibold text-ellipsis whitespace-nowrap text-[color:var(--text-strong)]';

export const SC_ECHO_DESC =
  'overflow-hidden text-xs text-ellipsis whitespace-nowrap text-[color:var(--text-desc)]';

export const SC_ECHO_CHANGE =
  'flex-none cursor-pointer border-0 bg-transparent px-0 py-1 text-xs text-[color:var(--brand)] hover:text-[color:var(--brand-hover)] hover:underline';

/* ── 底栏一行 ───────────────────────────────────────────────────────── */
export const SC_FOOTER_ROW =
  'flex min-h-8 w-full min-w-0 items-center justify-between gap-3 [&>*]:min-w-0 [&_[data-slot=tool-settings]]:flex-none [&_[data-testid=tool-settings-trigger]]:h-7 [&_[data-testid=tool-settings-trigger]]:w-auto [&_[data-testid=tool-settings-trigger]]:rounded-[var(--radius-control)] [&_[data-testid=tool-settings-trigger]]:border [&_[data-testid=tool-settings-trigger]]:border-[var(--border)] [&_[data-testid=tool-settings-trigger]]:bg-[var(--surface-soft)] [&_[data-testid=tool-settings-trigger]]:px-2.5 [&_[data-testid=tool-settings-trigger]]:text-xs [&_[data-testid=tool-settings-trigger]]:whitespace-nowrap [&_[data-slot=tool-settings-chip]]:hidden [&_[data-slot=tool-settings-popover]]:right-0 [&_[data-slot=tool-settings-popover]]:left-auto [&_[data-slot=tool-settings-popover]]:w-[400px] [&_[data-slot=tool-settings-popover]]:max-w-[calc(100vw-32px)] [&_.sc-count-row]:min-w-0 [&_.sc-count-row]:flex-1 [&_.sc-count-row]:justify-start [&_.sc-count-row]:gap-2.5 [&_.sc-count-label]:flex-none [&_.sc-count-label]:overflow-hidden [&_.sc-count-label]:whitespace-nowrap [&_.sc-count-label_small]:overflow-hidden [&_.sc-count-label_small]:text-ellipsis [&_.sc-count-label_small]:whitespace-nowrap [&_.sc-count-label_small]:text-xs [&_.sc-count-label_small]:text-[color:var(--text-desc)]';

/** 共享 `NumberStepper` 在提交卡内的尺寸收口 */
export const SC_FORM_FOOTER_STEPPER =
  '[&_[data-slot=number-stepper]]:flex-none [&_[data-slot=number-stepper]]:overflow-hidden [&_[data-slot=number-stepper]]:rounded-[var(--radius-control)] [&_[data-slot=number-stepper]_button]:bg-[var(--surface-soft)] [&_[data-slot=number-stepper]_button]:text-lg';

/** 生成设置四组下拉：高 40 / 灰底 / 透明边框 */
export const SC_SELECT_TRIGGER =
  'h-10 rounded-[var(--radius-control)] border-transparent bg-[var(--surface-soft)] px-3';

/** 右栏页签面板内的两栏吃掉剩余高度 */
export const SC_TAB_PANEL = "[&[data-slot='output-tab-panel']>_.sc-showcase]:flex-1 [&[data-slot='output-tab-panel']>_.sc-showcase]:min-h-0 [&[data-slot='output-tab-panel']>_[data-slot=tool-result-pane]]:flex-1 [&[data-slot='output-tab-panel']>_[data-slot=tool-result-pane]]:min-h-0";
