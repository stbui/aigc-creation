/**
 * 结算页的骨架与控件类串 —— 原 `./style.css`（835 行）逐条转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：页面不再有 `.css` 文件，所有 `.co-*` 选择器改为
 * 本文件的类串常量，由各组件以 `className={...}` 消费。原样式表里用到的
 * `--co-*` 局部变量已内联为 `tokens.css` 的语义令牌（`--border` / `--text-muted` …）。
 *
 * 断点统一 `max-[901px]:` / `max-[641px]:`（= `width < 901px`，即 ≤900 闭区间），
 * 与外壳 900 断点对齐，见 docs/design/standards/responsive-layout.md §1.2。
 * 动画 `fadeIn` 用 Tailwind 内置的 `animate-in fade-in`（tw-animate-css）。
 */

/** 页面根：定宽 1120 居中，顶部 4 / 底部 64 */
export const CO_PAGE =
  'mx-auto box-border w-full max-w-[1120px] px-0 pt-1 pb-16 animate-in fade-in duration-300 max-[641px]:pb-8';

/** 加载 / 失败 / 结果三态：收窄到 560 居中 */
export const CO_SHELL = 'mx-auto w-full max-w-[560px]';

/* ── 页头 ───────────────────────────────────────────────────────────── */
export const CO_HEAD_TOP =
  'mb-2.5 flex items-center justify-between gap-3';

export const CO_BACK =
  'inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-1.5 text-[13px] font-semibold text-[color:var(--text-muted)] transition-colors hover:text-[color:var(--brand)]';

export const CO_TRUST =
  'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color-mix(in_srgb,var(--success-text)_10%,transparent)] px-2.5 py-1 text-xs font-semibold text-[color:var(--success-text)]';

export const CO_HEAD = 'mb-5';

export const CO_HEAD_TITLE = 'mb-1 flex items-center gap-2.5';

export const CO_HEAD_H1 =
  'm-0 text-[26px] leading-[34px] tracking-[-0.4px] text-[color:var(--text-strong)] max-[641px]:text-[22px] max-[641px]:leading-[30px]';

export const CO_HEAD_SUB = 'm-0 text-[13px] text-[color:var(--text-muted)]';

export const CO_HEAD_BADGE =
  'flex-none rounded-[var(--radius-pill)] bg-[var(--brand-bg)] px-2.5 py-[3px] text-xs leading-5 font-semibold text-[color:var(--brand)]';

/* ── 双列骨架 ───────────────────────────────────────────────────────── */
export const CO_LAYOUT =
  'grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5 max-[901px]:grid-cols-[minmax(0,1fr)] max-[901px]:gap-4';

export const CO_MAIN = 'flex min-w-0 flex-col gap-4';

export const CO_CARD =
  'rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--card-bg)] px-[22px] py-5 max-[641px]:p-4';

export const CO_CARD_HEAD =
  'mb-1.5 flex items-baseline justify-between gap-3';

export const CO_CARD_H2 =
  'm-0 flex items-center text-[15px] font-semibold text-[color:var(--text-strong)]';

export const CO_CARD_META = 'flex-none text-xs text-[color:var(--text-desc)]';

export const CO_STEP =
  'mr-2 inline-grid size-5 place-items-center rounded-md bg-[var(--brand-bg)] text-xs leading-none font-bold text-[color:var(--brand)]';

/* ── 商品主视觉行 ───────────────────────────────────────────────────── */
export const CO_PRODUCT =
  'mt-3.5 flex items-center gap-3.5 rounded-[var(--radius-card)] border border-[var(--border-row)] bg-[var(--surface-tint)] p-3.5 max-[641px]:flex-wrap';

export const CO_PRODUCT_ICON =
  'grid size-[52px] flex-none place-items-center rounded-[14px] bg-[var(--brand-bg)] text-[color:var(--brand)]';

export const CO_PRODUCT_BODY = 'min-w-0 flex-1';

export const CO_PRODUCT_NAME =
  'm-0 text-base leading-[22px] font-semibold break-words text-[color:var(--text-strong)]';

export const CO_PRODUCT_META =
  'mt-1 mb-0 text-xs leading-[18px] text-[color:var(--text-muted)]';

export const CO_PRODUCT_PRICE =
  'flex-none text-[17px] font-bold tabular-nums text-[color:var(--text-strong)] max-[641px]:ml-[66px]';

export const CO_PRODUCT_TAGS = 'm-0 mt-3 flex list-none flex-wrap gap-2 p-0';

export const CO_PRODUCT_TAG =
  'rounded-[var(--radius-pill)] border border-[var(--border-row)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[color:var(--text-body)]';

export const CO_PERKS =
  'm-0 mt-2 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-2.5 p-0 max-[641px]:grid-cols-[minmax(0,1fr)]';

export const CO_PERK =
  'flex items-start gap-2 text-[13px] leading-5 text-[color:var(--text-body)]';

export const CO_PERK_ICON = 'mt-[3px] flex-none text-[color:var(--success-text)]';

/* ── 支付方式 ───────────────────────────────────────────────────────── */
export const CO_PAY_LIST = 'mt-3 flex flex-col gap-2';

const CO_PAY_OPTION_BASE =
  'flex items-center gap-3 rounded-[var(--radius-card)] border px-4 py-3.5';

export const CO_PAY_OPTION_ACTIVE =
  `${CO_PAY_OPTION_BASE} border-[var(--brand)] bg-[var(--brand-bg)]`;

export const CO_PAY_OPTION_SELECTABLE = `${CO_PAY_OPTION_BASE} w-full cursor-pointer border-[var(--border)] bg-[var(--card-bg)] text-left transition-colors hover:border-[var(--brand)] data-[active=true]:border-[var(--brand)] data-[active=true]:bg-[var(--brand-bg)]`;

export const CO_PAY_EMPTY =
  'mt-3 flex items-start gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface-tint)] px-4 py-3.5';

export const CO_PAY_EMPTY_WARN =
  'mt-3 flex items-start gap-3 rounded-[var(--radius-card)] border border-[color-mix(in_srgb,var(--warn-text)_35%,var(--border))] bg-[color-mix(in_srgb,var(--warn-text)_6%,var(--card-bg))] px-4 py-3.5';

export const CO_PAY_EMPTY_ICON =
  'grid size-7 flex-none place-items-center rounded-[var(--radius-control)] bg-[var(--brand-bg)] text-sm font-bold text-[color:var(--brand)]';

export const CO_PAY_EMPTY_ICON_WARN =
  'grid size-7 flex-none place-items-center rounded-[var(--radius-control)] bg-[var(--warn-text)] text-sm font-bold text-[color:var(--on-brand)]';

export const CO_PAY_EMPTY_TITLE =
  'mt-[3px] mb-0 text-[13px] font-semibold text-[color:var(--text-strong)]';

export const CO_PAY_EMPTY_DESC =
  'mt-1 mb-0 text-xs leading-[18px] text-[color:var(--text-muted)]';

export const CO_BLOCKED = 'mt-3 flex flex-col gap-2.5';

export const CO_PAY_ICON =
  'grid size-9 flex-none place-items-center rounded-[10px] bg-[var(--brand)] text-[13px] font-bold text-[color:var(--on-brand)]';

export const CO_PAY_BODY = 'min-w-0 flex-1';

export const CO_PAY_NAME = 'text-sm font-semibold text-[color:var(--text-strong)]';

export const CO_PAY_DESC =
  'mt-0.5 text-xs leading-[18px] text-[color:var(--text-muted)]';

export const CO_PAY_CHECK = 'flex-none text-[color:var(--brand)]';

/* ── 帮助信息 ───────────────────────────────────────────────────────── */
export const CO_HELP = 'mt-2 flex flex-col gap-3';

export const CO_HELP_TEXT =
  'm-0 text-[13px] leading-[21px] break-words whitespace-pre-wrap text-[color:var(--text-body)]';

export const CO_HELP_IMAGE =
  'block h-auto w-[min(100%,220px)] rounded-[var(--radius-control)] border border-[var(--border-row)] bg-[var(--surface)] object-contain';

/* ── 结算栏 ─────────────────────────────────────────────────────────── */
export const CO_SIDE = 'min-w-0 sticky top-6 max-[901px]:static';

export const CO_SIDE_CARD =
  'rounded-[var(--radius-panel)] border border-[var(--border)] border-t-[3px] border-t-[var(--brand)] bg-[var(--card-bg)] p-5 shadow-[0_6px_20px_color-mix(in_srgb,var(--text-strong)_5%,transparent)] max-[641px]:p-4';

export const CO_SIDE_TITLE =
  'm-0 mb-3 text-[15px] font-semibold text-[color:var(--text-strong)]';

export const CO_COUPON_BOX =
  'mt-3.5 rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--surface-tint)] px-3 py-2.5';

export const CO_COUPON = 'm-0 flex items-center gap-2';

export const CO_COUPON_ICON = 'flex-none text-[color:var(--brand)]';

export const CO_COUPON_LABEL =
  'flex-none text-xs font-semibold text-[color:var(--text-strong)]';

export const CO_COUPON_INPUT =
  'h-9 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-2.5 text-[13px] text-[color:var(--text-strong)] placeholder:text-[color:var(--text-desc)] focus:border-[var(--brand)] focus:shadow-[0_0_0_2px_color-mix(in_srgb,var(--brand)_12%,transparent)] focus:outline-none';

export const CO_COUPON_TIP =
  'mt-1.5 ml-[22px] text-xs leading-4 text-[color:var(--text-desc)]';

export const CO_HINT = 'mt-2 mb-0 text-xs leading-[18px] text-[color:var(--text-muted)]';

export const CO_HINT_ERROR = 'mt-2 mb-0 text-xs leading-[18px] text-[color:var(--danger-text)]';

export const CO_TOTAL =
  'mt-4 flex items-baseline justify-between gap-3 rounded-[var(--radius-card)] bg-[color-mix(in_srgb,var(--brand)_6%,var(--card-bg))] px-4 py-3.5';

export const CO_TOTAL_LABEL = 'text-[13px] font-semibold text-[color:var(--text-strong)]';

export const CO_TOTAL_STRONG =
  'text-[32px] leading-[38px] font-bold tracking-[-0.8px] tabular-nums text-[color:var(--brand)] max-[641px]:text-[28px] max-[641px]:leading-[34px]';

export const CO_SUB =
  'mt-2.5 flex flex-col items-start gap-[3px] text-xs leading-[18px] tabular-nums text-[color:var(--text-desc)]';

export const CO_PAY_BTN =
  'mt-4 flex min-h-12 w-full cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-0 bg-[var(--brand)] px-5 py-3 text-[15px] font-semibold text-[color:var(--on-brand)] shadow-[0_4px_12px_color-mix(in_srgb,var(--brand)_22%,transparent)] transition-[background,transform] hover:not-disabled:-translate-y-px hover:not-disabled:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:bg-[var(--border-hover)] disabled:shadow-none';

export const CO_QR = 'mt-3.5 flex flex-col items-center gap-2';

export const CO_QR_IMG = 'rounded-[var(--radius-control)] border border-[var(--border)]';

export const CO_QR_HINT = 'm-0 text-center text-xs leading-[18px] text-[color:var(--text-muted)]';

export const CO_PAY_SECONDARY_ACTIONS = 'flex flex-wrap justify-center gap-2';

export const CO_STRIPE = 'mt-3.5';

export const CO_STRIPE_FORM = 'flex flex-col gap-2.5';

export const CO_REFRESH_PAYMENT =
  'mt-2.5 w-full cursor-pointer border-0 bg-transparent p-[9px_14px] text-[13px] text-[color:var(--text-desc)] hover:not-disabled:text-[color:var(--text-body)] hover:not-disabled:underline hover:not-disabled:underline-offset-[3px] disabled:cursor-wait disabled:opacity-60';

export const CO_BTN =
  'cursor-pointer rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-[18px] py-2 text-[13px] text-[color:var(--text-body)] transition-colors hover:border-[var(--brand)] hover:text-[color:var(--brand)]';

export const CO_BTN_PRIMARY =
  'cursor-pointer rounded-[var(--radius-control)] border border-[var(--brand)] bg-[var(--brand)] px-[18px] py-2 text-[13px] text-[color:var(--on-brand)] transition-colors hover:border-[var(--brand-hover)] hover:bg-[var(--brand-hover)]';

export const CO_SIDE_NOTE =
  'mt-3.5 border-t border-[var(--border-row)] pt-3 text-center text-xs leading-[18px] text-[color:var(--text-desc)]';

/* ── 支付结果 ───────────────────────────────────────────────────────── */
export const CO_RESULT =
  'rounded-[var(--radius-hero)] border border-[var(--border)] bg-[var(--card-bg)] px-7 pt-9 pb-7 text-center animate-in fade-in duration-300 max-[641px]:rounded-[var(--radius-panel)] max-[641px]:px-[18px] max-[641px]:pt-7 max-[641px]:pb-[22px]';



export const CO_RESULT_ICON =
  'mx-auto mb-4 grid size-14 place-items-center rounded-full text-[color:var(--on-brand)]';

export const CO_RESULT_ICON_SUCCESS = `${CO_RESULT_ICON} bg-[var(--success-text)]`;

export const CO_RESULT_ICON_TIMEOUT = `${CO_RESULT_ICON} bg-[var(--warn-text)]`;

export const CO_RESULT_ICON_FAILED = `${CO_RESULT_ICON} bg-[var(--danger-text)]`;

export const CO_RESULT_TITLE =
  'm-0 mb-1.5 text-xl leading-7 text-[color:var(--text-strong)]';

export const CO_RESULT_DESC = 'm-0 mb-5 text-[13px] text-[color:var(--text-muted)]';

export const CO_RESULT_ROWS =
  'm-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-row)] bg-[var(--surface-tint)] text-left';

export const CO_RESULT_ROW =
  'flex justify-between gap-4 border-t border-[var(--border-row)] px-3.5 py-[11px] text-[13px] first:border-t-0';

export const CO_RESULT_ROW_DT = 'text-[color:var(--text-muted)]';

export const CO_RESULT_ROW_DD =
  'm-0 font-semibold tabular-nums text-[color:var(--text-strong)]';

export const CO_RESULT_ACTIONS =
  'mt-[22px] flex justify-center gap-2.5 max-[641px]:flex-col';

export const CO_RESULT_ACTION_BTN =
  'cursor-pointer rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-[18px] py-2 text-[13px] text-[color:var(--text-body)] transition-colors hover:border-[var(--brand)] hover:text-[color:var(--brand)] max-[641px]:w-full';

export const CO_RESULT_ACTION_BTN_PRIMARY =
  'cursor-pointer rounded-[var(--radius-control)] border border-[var(--brand)] bg-[var(--brand)] px-[18px] py-2 text-[13px] text-[color:var(--on-brand)] transition-colors hover:border-[var(--brand-hover)] hover:bg-[var(--brand-hover)] max-[641px]:w-full';
