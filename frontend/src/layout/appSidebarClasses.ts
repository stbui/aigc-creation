/**
 * 侧边导航（SideRail + AppSidebar）的类串 —— 原 `./AppSidebar.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。宽度由类托管 —— 桌面 176px 横排 /
 * ≤1366px 塌缩 100px 垂直轨 / ≤900px 由移动抽屉接管（`AppSidebar.tsx` 的
 * Sheet）。断点按线上实拍 2026-10-28 实测：1366 → 100px 轨 / 1367 → 176px 横排。
 *
 * 2026-12-14 紧凑化：条目 45 → 36px、分组间距 16 → 8px、条目间距 4 → 2px、
 * 图标 24 → 20px；列宽与断点不变，移动抽屉的 45px 触控高度保留。
 *
 * 图标着色的 `filter` 链（灰度 → 品牌紫）无法用语义令牌表达，保留任意值。
 */

const SB_ICON_FILTER_ACTIVE =
  'filter-[brightness(0)_saturate()_invert(34%)_sepia(78%)_saturate(2147%)_hue-rotate(232deg)_brightness(88%)_contrast(90%)]';

/* ── 外壳（AppSidebar.tsx 的 .app-sider-wrap）────────────────────── */
export const SB_SIDER_WRAP =
  'sticky top-[var(--workspace-topbar-height,56px)] max-h-[calc(100vh_-_var(--workspace-topbar-height,56px))] w-[176px] flex-none overflow-visible bg-[var(--card-bg)] max-[1366px]:w-[100px] max-[901px]:hidden';

/* ── 侧栏主体 ─────────────────────────────────────────────────────── */
export const SB_NAV =
  'box-border flex h-full flex-col overflow-visible border-r border-[var(--border-soft)] bg-[var(--card-bg)] py-3 pr-3 pb-4 pl-6 max-[1366px]:p-2 max-[1366px]:pb-5 max-[901px]:w-full! max-[901px]:h-auto! max-[901px]:min-h-full! max-[901px]:border-r-0! max-[901px]:p-2!';

const SB_SECTIONS_SCROLL =
  'min-h-0 grid flex-auto grid-rows-[repeat(auto,max-content)] content-start gap-2 overflow-hidden overflow-y-auto pt-1 pr-1.5 [scrollbar-width:thin] [scrollbar-color:var(--media-brand-scrollbar)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-[var(--radius-pill)] [&::-webkit-scrollbar-thumb]:bg-[var(--media-brand-scrollbar)]';

export const SB_SECTIONS = SB_SECTIONS_SCROLL;

export const SB_SECTIONS_HAS_MORE =
  '[mask-image:linear-gradient(to_bottom,var(--mask-opaque)_calc(100%_-_28px),transparent)]';

export const SB_SECTION = 'min-w-0';

export const SB_SECTION_TOGGLE =
  'flex h-6 w-full cursor-pointer items-center justify-between rounded-[6px] border-0 bg-transparent px-1 text-left font-[inherit] text-sm leading-5 text-[color:var(--wb-text)] hover:bg-[var(--surface-brand-5)] focus-visible:bg-[var(--surface-brand-5)] [&_svg]:flex-none [&_svg]:text-[color:var(--text-body)] [&_svg]:transition-transform [&_svg]:duration-[180ms] max-[1366px]:h-6 max-[1366px]:text-xs max-[1366px]:leading-[18px] max-[1366px]:[&_svg]:size-3 max-[901px]:h-11!';

export const SB_SECTION_TOGGLE_CLOSED = '[&_svg]:rotate-180';

export const SB_SECTION_LABEL =
  'min-w-0 overflow-hidden text-ellipsis whitespace-nowrap max-[1366px]:text-xs max-[901px]:text-[13px]!';

export const SB_LIST = 'grid gap-0.5 pt-0.5';

/* ── 菜单条目（与底部入口共用同一套结构，差异只在高度与字号）──────── */
const SB_ITEM_BASE =
  'flex w-full min-w-0 cursor-pointer items-center justify-start gap-2.5 rounded-[var(--radius-control)] border-0 bg-none px-1 py-1 text-left text-[13px] font-normal leading-5 no-underline text-[color:var(--wb-text)] transition-[background,color] duration-[180ms] hover:bg-[var(--surface-brand-5)] hover:text-[color:var(--brand)]';

export const SB_ITEM = `${SB_ITEM_BASE} h-9 max-[1366px]:h-[60px]! max-[1366px]:w-[77px]! max-[1366px]:flex-col! max-[1366px]:justify-center! max-[1366px]:gap-0.5! max-[1366px]:px-0.5! max-[1366px]:py-[5px]! max-[901px]:h-[45px]! max-[901px]:w-full! max-[901px]:flex-row! max-[901px]:justify-start! max-[901px]:gap-3! max-[901px]:px-1! max-[901px]:py-2!`;

export const SB_ITEM_ACTIVE = 'bg-[var(--brand-bg)]! text-[color:var(--brand)]';

export const SB_ITEM_DISABLED = 'cursor-not-allowed opacity-55 hover:bg-none! hover:text-[color:var(--wb-text)]!';

export const SB_LABEL =
  'min-w-0 overflow-hidden text-ellipsis whitespace-nowrap max-[1366px]:text-center! max-[1366px]:text-xs! max-[1366px]:font-medium! max-[1366px]:leading-[14px]! max-[901px]:text-left! max-[901px]:text-[13px]! max-[901px]:font-normal! max-[901px]:leading-5!';

export const SB_ICON = 'grid size-5 shrink-0 place-items-center [&_img]:block [&_img]:h-auto [&_img]:max-h-5 [&_img]:w-auto [&_img]:max-w-5 [&_img]:opacity-[0.62] [&_img]:grayscale [&_img]:transition-[filter] [&_img]:duration-[180ms]';

export const SB_ICON_ACTIVE =
  '[&_img]:brightness-0 [&_img]:saturate-50 [&_img]:sepia [&_img]:hue-rotate-[232deg] [&_img]:contrast-90';

/* ── 底部入口 ─────────────────────────────────────────────────────── */
export const SB_FOOTER = 'relative z-[3] mt-2 flex flex-none flex-col gap-0.5 max-[1366px]:left-2 max-[901px]:left-auto!';

export const SB_FOOTER_ITEM =
  'flex h-9 w-full min-w-0 cursor-pointer items-center justify-start gap-2.5 rounded-[var(--radius-control)] border-0 bg-none px-1 py-1 text-left text-sm leading-5 no-underline text-[color:var(--wb-text)] transition-[background,color] duration-[180ms] hover:bg-[var(--surface-brand-5)] hover:text-[color:var(--brand)] max-[1366px]:h-[60px]! max-[1366px]:flex-col! max-[1366px]:justify-center! max-[1366px]:gap-0.5! max-[1366px]:px-0.5! max-[1366px]:py-[5px]! max-[1366px]:text-center! max-[1366px]:text-xs! max-[1366px]:leading-[14px]! max-[901px]:h-11! max-[901px]:flex-row! max-[901px]:justify-start! max-[901px]:gap-3! max-[901px]:px-1! max-[901px]:py-2! max-[901px]:text-left! max-[901px]:text-sm! max-[901px]:leading-5!';

/* ── 移动抽屉（AppSidebar.tsx）───────────────────────────────────── */
export const SB_MOBILE_DRAWER = 'w-[280px]! max-w-[calc(100vw-16px)]!';

/** 抽屉顶部补桌面顶导里的三个入口（首页/套餐/邀请） */
export const SB_MOBILE_LINKS =
  'grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 border-b border-[var(--border)] px-3 pt-3 pb-2 [&_a]:flex [&_a]:h-[38px] [&_a]:items-center [&_a]:justify-center [&_a]:rounded-[var(--radius-control)] [&_a]:bg-[var(--brand-bg)] [&_a]:text-[13px] [&_a]:font-semibold [&_a]:no-underline [&_a]:text-[color:var(--brand)]';

export { SB_ICON_FILTER_ACTIVE };

/* ── 003-009 前端一期入口的「待接入」角标 ──────────────────────────
 * 能力还没注册进后端，入口可点但未接入生成；1366px 以下的垂直轨只有图标，
 * 放不下角标，此时只保留无障碍说明（见 SideRail 的 sr-only 文本）。
 */
export const SB_ITEM_BADGE =
  'ml-auto shrink-0 rounded-[var(--radius-pill)] bg-[var(--brand-bg)] px-1.5 py-px text-[10px] font-medium leading-4 text-[color:var(--brand)] max-[1366px]:hidden';
