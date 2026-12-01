import { cn } from '../ui/lib/cn';

/**
 * StateViews 全站状态组件的 Tailwind 类串 (2026-11-30 CSS→Tailwind 迁移)。
 *
 * 迁移自 StateViews.css；语义与视觉逐值保持：
 *   - 骨架屏占住最终布局形状, 内容到达时零位移 (转圈会让区域塌陷再撑开)
 *   - 空态与失败态视觉可区分: 空态品牌紫插画, 失败态红色
 *   - 色值全部 var(--token), 不写裸 hex
 *
 * 调用方需要覆盖内部元素时 (如 ToolResultCards 生成中卡)：
 *   - StateSkeleton / StateLoading / StateError 的根可传 className；
 *   - 也可用 `data-slot` 属性选择器（`[&_[data-slot='state-spinner']]:…`），
 *     与 shadcn 组件的 slot 约定一致，避免脆弱的类名通配。
 *
 * e2e 契约（tests/state-contract.spec.ts）依赖的类名逐字保留：
 *   `.state-skeleton` / `.is-card` / `.state-error` / `.state-error-title` /
 *   `button.state-btn.is-primary`。
 */

/* ── 骨架屏 ────────────────────────────────────────────────────── */

/** 脉动: 用 opacity 而非位移, 位移在网格里会带动周围元素抖动 */
export const STATE_SKELETON_ANIM = 'animate-[state-skeleton-pulse_1.4s_ease-in-out_infinite]';

export const STATE_SKELETON_ITEM = cn(
  'flex min-w-0 flex-col gap-[var(--space-8)] [&>*]:animate-[state-skeleton-pulse_1.4s_ease-in-out_infinite]',
  // 交错延迟（对应原 nth-child(2n)/3n 延迟）
  '[&:nth-child(2n)>*]:[animation-delay:200ms] [&:nth-child(3n)>*]:[animation-delay:400ms]',
);

export const STATE_SKELETON_VARIANTS = {
  /** 卡片网格 (作品页 / 素材库) */
  card: 'grid grid-cols-[repeat(var(--skeleton-columns,6),minmax(0,1fr))] gap-[var(--space-16)]',
  /** 列表行 (积分流水 / 订单) */
  row: 'grid grid-cols-1 gap-[var(--space-12)]',
  /** 面板块 (工作台数据面板) */
  panel: 'grid grid-cols-1 gap-[var(--space-12)]',
  /** 单个大块 (整页加载) */
  block: 'grid min-h-[180px] grid-cols-1 gap-0',
} as const;

export const STATE_SKELETON_THUMB =
  'block aspect-square w-full rounded-[var(--radius-card)] bg-[var(--surface)]';

export const STATE_SKELETON_LINE_BASE =
  'block h-[10px] rounded-[var(--radius-pill)] bg-[var(--surface)]';

export const STATE_SKELETON_LINE_WIDE = 'h-[14px] w-[60%]';

export const STATE_SKELETON_LINE_SHORT = 'w-[40%]';

export const STATE_SKELETON_BLOCK =
  'block h-full w-full min-h-[inherit] rounded-[var(--radius-card)] bg-[var(--surface)]';

/* ── 行内加载 ──────────────────────────────────────────────────── */

export const STATE_LOADING =
  'flex min-h-[180px] flex-col items-center justify-center gap-[var(--space-12)] px-[var(--space-16)] py-[var(--space-48)] text-[13px] text-[var(--text-muted)]';

export const STATE_LOADING_FULL = 'min-h-screen';

export const STATE_LOADING_TIP = 'text-[13px] text-[var(--text-muted)]';

export const STATE_SPINNER = cn(
  'size-7 animate-[state-spinner-rotate_0.8s_linear_infinite] rounded-full border-2 border-[var(--border)] border-t-[var(--brand)]',
);

export const STATE_SPINNER_SMALL = 'size-[18px]';

/**
 * 按钮内的小号转圈（`state-spinner is-small`）。
 * 20+ 处「提交中 / 加载中」按钮图标共用，集中一个常量免逐处复制。
 * 按钮基座自带 `gap-2`，转圈与文案的间距由此而来。
 */
export const STATE_SPINNER_SMALL_ALL =
  'state-spinner is-small size-[18px] animate-[state-spinner-rotate_0.8s_linear_infinite] rounded-full border-2 border-[var(--border)] border-t-[var(--brand)]';

/* ── 空态 / 失败态 ─────────────────────────────────────────────── */

export const STATE_EMPTY =
  'flex flex-col items-center justify-center gap-[var(--space-10)] px-[var(--space-24)] py-[var(--space-48)] text-center text-[var(--text-muted)]';

export const STATE_EMPTY_COMPACT = 'gap-[var(--space-8)] px-[var(--space-16)] py-[var(--space-32)]';

export const STATE_TITLE =
  'm-0 text-[15px] font-semibold leading-[22px] text-[var(--text-strong)]';

export const STATE_DESC = 'm-0 max-w-[420px] text-[13px] leading-[20px] text-[var(--text-muted)]';

export const STATE_ERROR = STATE_EMPTY;

export const STATE_ERROR_COMPACT = STATE_EMPTY_COMPACT;

export const STATE_ERROR_DETAIL = cn(
  'm-0 max-w-full rounded-[var(--radius-control)] bg-[var(--danger-soft-bg)] px-[var(--space-12)] py-[var(--space-8)] text-[12px] leading-[18px] text-[var(--danger-soft-text)] [overflow-wrap:anywhere]',
);

export const STATE_ACTION = 'mt-[var(--space-6)]';

/* ── 状态按钮 (与 .exc-btn 同一套视觉) ─────────────────────────── */

export const STATE_BTN = cn(
  'inline-flex h-9 cursor-pointer items-center justify-center gap-[var(--space-6)] rounded-[var(--radius-control)] border border-transparent px-[var(--space-20)] text-sm leading-none transition-colors duration-150',
  'disabled:cursor-not-allowed disabled:opacity-55',
);

export const STATE_BTN_PRIMARY = 'bg-[var(--brand)] text-[var(--card-bg)] hover:bg-[var(--brand-hover)]';

export const STATE_BTN_GHOST =
  'border-[var(--border)] bg-[var(--card-bg)] text-[var(--text-body)] hover:border-[var(--brand)] hover:text-[var(--brand)]';

export const STATE_BTN_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]';

/* ── 生成中骨架（ToolEmptyState.ToolGeneratingState 共用）───────── */

/**
 * `pk-result-generating` 内的 block 骨架：撑满白底卡剩余高度。
 * 原 CSS 为 `.pk-result-generating .state-skeleton.is-block` 三条规则；
 * 由 ToolGeneratingState 在渲染时显式组合，不再依赖父选择器。
 */
export const STATE_SKELETON_BLOCK_IN_GENERATING = 'flex-1 min-h-0! [&>.state-skeleton-item]:flex-1 [&>.state-skeleton-item>*]:h-full';
