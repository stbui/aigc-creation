/**
 * 站内消息铃铛的类串 —— 原 `./NotificationBell.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。与 `.app-quota` 同一视觉尺度：
 * 32px 高、12px 字号、中性色，不在 64px 顶栏里抢过品牌与导航。
 */

export const NB_TRIGGER = 'w-8';

export const NB_PANEL = 'w-[320px] max-w-[calc(100vw_-_32px)]';

export const NB_HEAD =
  'flex items-center justify-between border-b border-[var(--border)] px-1 pt-1 pb-2 text-[13px] font-semibold text-[color:var(--text-strong)]';

export const NB_BODY = 'max-h-[360px] overflow-y-auto pt-1';

export const NB_EMPTY = 'flex items-center justify-center py-6';

/** 未读用左侧圆点而非整行底色：底色会让列表看起来每一行都是「选中的」 */
export const NB_ITEM =
  'flex w-full cursor-pointer flex-col gap-0.5 rounded-[var(--radius-control)] border-0 bg-transparent px-2.5 py-2 text-left hover:bg-[var(--surface)]';

export const NB_TITLE = 'flex items-center gap-1.5 text-[13px] font-semibold text-[color:var(--text-strong)]';

export const NB_DOT = 'inline-block size-1.5 flex-none rounded-[var(--radius-pill)] bg-[var(--brand)]';

export const NB_TEXT =
  'line-clamp-2 text-xs leading-normal text-[color:var(--text-body)]';

export const NB_TIME = 'text-xs text-[color:var(--text-desc)]';
