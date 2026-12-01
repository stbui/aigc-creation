/**
 * 用户账户菜单（UserAccountMenu）的类串 —— 原 `./UserAccountMenu.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。触发钮共用 `appHeaderClasses.ts`
 * 的 `AH_HEADER_ACTION` 底座；下拉面板挂 `[data-slot=dropdown-menu-content]`，
 * 条目级覆盖用 `[[data-slot=dropdown-menu-content]_&]:` 任意变体表达。
 * 大面板不做缩放入场（`animate-none!`）。
 */

/* ── 触发钮 ───────────────────────────────────────────────────────── */
export const UA_TRIGGER = 'pr-2! pl-1!';

export const UA_TRIGGER_OPEN = 'bg-[var(--brand-bg)]!';

export const UA_TRIGGER_AVATAR =
  'flex-none bg-[var(--brand)] text-xs font-semibold text-[color:var(--on-brand)]';

export const UA_EMAIL =
  'max-w-[168px] overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-[color:var(--text-body)] max-[1250px]:hidden max-[901px]:hidden';

export const UA_CHEVRON =
  'flex-none text-[color:var(--text-desc)] transition-transform duration-[180ms] group-data-[state=open]:rotate-180';

/* ── 下拉面板 ─────────────────────────────────────────────────────── */
export const UA_DROPDOWN =
  'w-[min(352px,calc(100vw_-_24px))]! rounded-[18px]! border-[var(--border-soft)]! bg-[var(--card-bg)]! p-0! shadow-[0_22px_60px_rgba(31,41,55,0.16)]! animate-none! [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:m-[2px_8px] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:min-h-[50px] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:h-auto [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:rounded-[11px] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:gap-2.5 [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:py-[7px] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:px-2 [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:text-[color:var(--text-body)] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]]:no-underline [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]:hover]:bg-[var(--surface-brand-4)] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item]:focus]:bg-[var(--surface-brand-4)] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-separator]]:mx-3 [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-separator]]:my-1.5 [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-separator]]:h-px [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-separator]]:bg-[var(--border-soft)] [[data-slot=dropdown-menu-content]_[data-slot=dropdown-menu-item][data-variant=destructive]]:text-[color:var(--danger-text)]';

/* ── 面板头部 ─────────────────────────────────────────────────────── */
export const UA_MENU_HEAD =
  'border-b border-[var(--border-soft)] bg-[radial-gradient(circle_at_90%_0%,rgba(85,70,216,0.1),transparent_42%),linear-gradient(180deg,var(--surface-gradient-top)_0%,var(--card-bg)_100%)] px-4 pt-4 pb-[14px] [&+[data-slot=dropdown-menu-item]]:mt-2';

export const UA_IDENTITY = 'flex items-center gap-[11px]';

export const UA_MENU_AVATAR =
  'flex-none bg-[linear-gradient(145deg,var(--brand)_0%,var(--brand-gradient-end)_100%)] text-[15px] font-bold text-[color:var(--on-brand)] shadow-[0_6px_16px_rgba(85,70,216,0.22)]';

export const UA_USER_COPY =
  'flex min-w-0 flex-1 flex-col gap-[3px] [&_strong]:overflow-hidden [&_strong]:text-sm [&_strong]:leading-5 [&_strong]:font-bold [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[color:var(--text-strong)] [&_span]:overflow-hidden [&_span]:text-xs [&_span]:leading-[18px] [&_span]:text-ellipsis [&_span]:whitespace-nowrap [&_span]:text-[color:var(--text-muted)]';

export const UA_BALANCE =
  'flex flex-none flex-col items-end gap-0.5 pl-2 [&_span]:text-xs [&_span]:leading-4 [&_span]:text-[color:var(--text-muted)] [&_strong]:text-lg [&_strong]:leading-[22px] [&_strong]:font-bold [&_strong]:text-[color:var(--text-strong)] [&_strong]:tabular-nums';

/* ── 套餐卡 ───────────────────────────────────────────────────────── */
export const UA_PACKAGE =
  'mt-[14px] rounded-[14px] border border-[rgba(85,70,216,0.15)] bg-[rgba(255,255,255,0.88)] p-3 shadow-[0_8px_22px_rgba(66,55,145,0.06)]';

export const UA_PACKAGE_MAIN = 'flex items-center gap-[9px]';

export const UA_PACKAGE_ICON =
  'inline-flex size-8 flex-none items-center justify-center rounded-[10px] bg-[var(--brand-bg)] text-[color:var(--brand)]';

export const UA_PACKAGE_COPY =
  'flex min-w-0 flex-1 flex-col gap-px [&_span]:text-xs [&_span]:leading-4 [&_span]:text-[color:var(--text-muted)] [&_strong]:overflow-hidden [&_strong]:text-sm [&_strong]:leading-5 [&_strong]:font-bold [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[color:var(--text-strong)]';

export const UA_PLAN_STATE =
  'flex-none rounded-[var(--radius-pill)] bg-[var(--surface)] px-2 py-[3px] text-xs font-semibold leading-4 text-[color:var(--text-muted)]';

export const UA_PLAN_STATE_ACTIVE = 'bg-[var(--success-solid-bg)] text-[color:var(--success-solid-text)]';

export const UA_PACKAGE_META =
  'mt-[11px] grid gap-1.5 border-t border-[var(--border-soft)] pt-2.5 [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-1.5 [&>span]:text-xs [&>span]:leading-[18px] [&>span]:text-[color:var(--text-muted)] [&_svg]:flex-none [&_svg]:text-[color:var(--text-desc)] [&_strong]:ml-auto [&_strong]:min-w-0 [&_strong]:overflow-hidden [&_strong]:text-xs [&_strong]:font-semibold [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[color:var(--text-body)]';

export const UA_PACKAGE_NOTE =
  'mt-[9px] mb-0 text-xs leading-[17px] text-[color:var(--warning-solid-text)]';

export const UA_PACKAGE_ACTION =
  'mt-2.5 inline-flex h-8 w-full cursor-pointer items-center justify-center gap-[5px] rounded-[9px] border border-[rgba(85,70,216,0.18)] bg-[var(--brand-bg)] text-xs font-bold no-underline text-[color:var(--brand)] transition-[background,border-color] duration-[180ms] hover:border-[var(--brand)] hover:bg-[var(--brand-chip-bg)]';

/* ── 菜单条目 ─────────────────────────────────────────────────────── */
export const UA_LINK_ICON =
  'inline-flex size-[30px] flex-none items-center justify-center rounded-[9px] bg-[var(--surface)] text-[color:var(--text-desc)] transition-[background,color] duration-[180ms] [[data-slot=dropdown-menu-item]:hover_&]:bg-[var(--brand-bg)] [[data-slot=dropdown-menu-item]:hover_&]:text-[color:var(--brand)] [[data-slot=dropdown-menu-item][data-variant=destructive]_&]:bg-[var(--danger-soft-bg)] [[data-slot=dropdown-menu-item][data-variant=destructive]_&]:text-[color:var(--danger-text)]';

export const UA_LINK_COPY =
  'flex min-w-0 flex-col gap-px [&_strong]:text-[13px] [&_strong]:leading-[18px] [&_strong]:font-semibold [&_strong]:text-[color:var(--text-body)] [[data-slot=dropdown-menu-item][data-variant=destructive]_&]:[&_strong]:text-[color:var(--danger-text)] [&_small]:text-xs [&_small]:leading-4 [&_small]:font-normal [&_small]:text-[color:var(--text-muted)]';
