/**
 * ToolHistoryPane / SkuHistoryPane 共享样式 —— 原 `./history-pane.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - 状态视图 (STATE_*) 由 StateViews 组件统一提供
 *   - 复杂选择器（`.redraw-history-pane .redraw-history-grid` 后代选择器）在组件层通过条件类名表达
 *   - 媒体查询用闭区间 `[@media(max-width:...)]:`
 */

/* ── 右侧常驻历史 ──────────────────────────────────────────────── */

export const HP_HISTORY_PANE =
  'flex flex-col w-full min-w-0 min-h-0 h-full bg-[var(--card-bg)] rounded-[14px] overflow-hidden';

export const HP_HISTORY_HEAD =
  'flex-none h-12 px-[11px] flex items-center justify-between gap-[var(--space-8)]';

export const HP_HISTORY_HEAD_H2 =
  'inline-flex items-center gap-[var(--space-6)] m-0 text-[12px] font-normal leading-[22px] text-[color:var(--text-body)]';

export const HP_HISTORY_HEAD_ACTIONS = 'flex items-center gap-[var(--space-4)]';

export const HP_HISTORY_COLLAPSE =
  'w-6 h-6 p-0 grid place-items-center border-0 rounded-[var(--radius-control)] bg-transparent text-[color:var(--text-muted)] cursor-pointer hover:text-[color:var(--brand)] hover:bg-[var(--brand-bg)] outline-none';

export const HP_HISTORY_SCROLL = 'flex-1 min-h-0 overflow-y-auto p-0 px-[11px] pb-[11px]';

export const HP_HISTORY_GRID =
  'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[var(--space-10)] [@media(max-width:1024px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:1024px)]:gap-[9px]';

export const HP_HISTORY_CARD =
  'border border-[var(--border)] rounded-[var(--radius-tag)] overflow-hidden no-underline text-[color:var(--text-muted)] bg-[var(--card-bg)]';

export const HP_HISTORY_CARD_IMG = 'block w-full aspect-square object-cover bg-[var(--surface)]';

export const HP_HISTORY_CARD_SPAN =
  'block p-[var(--space-6)_var(--space-8)] text-xs leading-[16px] whitespace-nowrap overflow-hidden text-ellipsis';

export const HP_HISTORY_EMPTY =
  'p-[var(--space-40)_0] text-center text-[color:var(--text-muted)] text-[13px]';

export const HP_HISTORY_LOADING =
  'flex flex-col items-center justify-center gap-[var(--space-8)] min-h-[120px] text-[color:var(--text-muted)] text-[12px]';

/* ── 历史卡操作 ─────────────────────────────────────────────────── */

export const HP_META_ACTIONS =
  'absolute top-[6px] right-[6px] z-[2] flex items-center gap-[var(--space-2)] opacity-0 pointer-events-none transition-opacity duration-[0.16s] group-hover/item:opacity-100 group-hover/item:pointer-events-auto group-focus-within/item:opacity-100 group-focus-within/item:pointer-events-auto [@media(hover:none)]:opacity-100 [@media(hover:none)]:pointer-events-auto';

export const HP_META_ACTIONS_BTN =
  'flex-none grid place-items-center w-6 h-6 p-0 border-0 rounded-[5px] bg-[rgba(22,25,33,0.55)] text-[color:var(--card-bg)] cursor-pointer hover:not-disabled:bg-[var(--brand)] hover:not-disabled:text-[color:var(--card-bg)] hover:not-disabled:outline-none';

export const HP_META_ACTION_DISABLED = 'cursor-wait opacity-55';

export const HP_HISTORY_DOWNLOAD =
  'flex-none grid place-items-center w-6 h-6 p-0 border-0 rounded-[5px] bg-[rgba(22,25,33,0.55)] text-[color:var(--card-bg)] cursor-pointer hover:bg-[var(--brand)] hover:text-[color:var(--card-bg)] hover:outline-none no-underline';

/* ── 预览 ──────────────────────────────────────────────────────── */

export const HP_PREVIEW_WRAP = 'relative';

export const HP_PREVIEW = 'relative block w-full p-0 border-0 bg-transparent cursor-zoom-in';

export const HP_PREVIEW_IMG = 'block w-full aspect-square object-cover';

export const HP_HISTORY_MISSING =
  'aspect-square grid place-items-center text-[color:var(--text-muted)] bg-[var(--surface)]';

/* ── 浮动按钮 ───────────────────────────────────────────────────── */

export const HP_FLOAT_TOGGLE_BASE =
  'fixed top-1/2 right-4 z-[91] grid place-items-center w-10 h-10 p-0 border-0 rounded-full bg-[var(--brand)] text-[color:var(--card-bg)] shadow-[0_4px_12px_rgba(31,35,41,0.2)] cursor-pointer -translate-y-1/2';

export const HP_FLOAT_TOGGLE =
  'hidden [@media(max-width:1200px)]:grid [@media(max-width:900px)]:top-auto [@media(max-width:900px)]:bottom-[calc(20px+env(safe-area-inset-bottom,0px))] [@media(max-width:900px)]:translate-y-0';

export const HP_FLOAT_TOGGLE_VISIBLE = 'hidden [@media(min-width:1201px)]:hidden';

/* ── 局部重绘三栏历史（收起态：只留标题行，原地展开） ───────────────── */

/**
 * 收起后右栏整体透明、只保留浮动标题行；`hidden` 的滚动区由调用方按状态
 * 决定是否渲染，不再依赖 `.history-collapsed` 页面类。
 */
export const HP_PANE_COLLAPSED = 'bg-transparent pt-[var(--space-8)]';

export const HP_HEAD_COLLAPSED =
  'mx-[var(--space-8)] px-[var(--space-16)] rounded-[14px] bg-[var(--card-bg)] shadow-[0_1px_3px_rgba(31,35,41,0.04)]';

/**
 * 局部重绘历史浮动入口：桌面收起后才出现（收起时以浮动按钮就地展开），
 * 窄屏（≤1200）常驻，移动端落到右下角避开中线控件。
 */
export const HP_FLOAT_TOGGLE_ALWAYS =
  'fixed top-1/2 right-4 z-[91] grid place-items-center w-10 h-10 p-0 border-0 rounded-full bg-[var(--brand)] text-[color:var(--card-bg)] shadow-[0_4px_12px_rgba(31,35,41,0.2)] cursor-pointer -translate-y-1/2 [@media(max-width:900px)]:top-auto [@media(max-width:900px)]:bottom-[calc(20px+env(safe-area-inset-bottom,0px))] [@media(max-width:900px)]:translate-y-0';

/** 未收起时，桌面不出现浮动入口（右栏仍在），窄屏仍需它开抽屉 */
export const HP_FLOAT_TOGGLE_EXPANDED_HIDDEN = '[@media(min-width:1201px)]:hidden';
