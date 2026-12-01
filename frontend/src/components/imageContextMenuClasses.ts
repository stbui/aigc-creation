/**
 * ImageContextMenu 的类串 —— 原 `./ImageContextMenu.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。
 * 菜单 portal 到 body 并用 `fixed` 定位，层级要高于查看器（900）。
 */

const IC_ITEM_BASE =
  'flex h-[34px] w-full cursor-pointer items-center gap-[9px] rounded-[var(--radius-tag)] border-0 bg-transparent px-2.5 text-left text-[13px] whitespace-nowrap text-[color:var(--text-body)] [&_svg]:shrink-0 [&_svg]:text-[color:var(--text-desc)]';

export const IC_MENU =
  'fixed z-[1300] min-w-[196px] rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--card-bg)] p-1.5 shadow-[0_12px_32px_rgba(23,26,43,0.16)] outline-none select-none animate-[img-context-in_120ms_ease-out]';

export const IC_ITEM = `${IC_ITEM_BASE} hover:bg-[var(--surface)] hover:text-[color:var(--text-strong)] focus-visible:bg-[var(--surface)] focus-visible:text-[color:var(--text-strong)]`;

export const IC_ITEM_ACTIVE = 'bg-[var(--surface)] text-[color:var(--text-strong)]';

export const IC_ITEM_DANGER =
  'text-[color:var(--danger-text)] [&_svg]:text-current hover:bg-[var(--danger-soft-bg)] hover:text-[color:var(--danger-text)]';

export const IC_ITEM_DANGER_ACTIVE = 'bg-[var(--danger-soft-bg)] text-[color:var(--danger-text)]';

export const IC_ICON_GAP = 'w-[15px] flex-none';

export const IC_SEP = 'mx-1 my-1.5 h-px bg-[var(--border-soft)]';
