/**
 * AssetLibraryModal 组件样式 —— 原 `./AssetLibraryModal.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - `.alp-card.is-active` 条件类名在组件层表达
 *   - 设计令牌一律消费 `var(--*)`
 *   - 媒体查询用闭区间 `[@media(max-width:640px)]:`
 *   - `:has()` 伪类用任意变体 `[&:has(...)]:`
 */

export const ALP_MODAL =
  'p-0! rounded-[20px] overflow-hidden shadow-[0_24px_80px_rgb(40_43_76_/_0.2)] border border-[var(--alp-border-7)] text-[color:var(--text-strong)] flex flex-col max-h-[min(760px,calc(100vh-40px))]';

export const ALP_BODY = 'flex-1 flex flex-col min-h-0 overflow-hidden';

export const ALP_HEADER =
  'flex-none flex items-center justify-between gap-[var(--space-16)] py-[22px] px-[26px] pb-[18px] border-b border-[var(--alp-border-8)]';

export const ALP_HEADER_MAIN = 'flex flex-col gap-[var(--space-4)]';

export const ALP_TITLE = 'm-0 text-[22px] leading-[30px] font-bold text-[color:var(--text-strong)]';

export const ALP_CLOSE =
  'flex-none w-[34px] h-[34px] grid place-items-center border-0 rounded-full bg-[var(--alp-surface-2)] text-[color:var(--alp-text-8)] cursor-pointer p-0 hover:bg-[var(--surface-1)] hover:text-[var(--alp-text-4)]';

export const ALP_TOOLBAR =
  'flex items-center justify-between gap-[var(--space-16)] py-[14px] px-[26px] bg-[var(--alp-surface-info)]';

export const ALP_GROUPS = 'flex items-center gap-[var(--space-8)] min-w-0 overflow-x-auto scrollbar-none';

export const ALP_CHIP =
  'inline-flex items-center gap-[var(--space-6)] h-[34px] px-[var(--space-12)] flex-none text-[13px] font-inherit text-[color:var(--alp-text-7)] bg-[var(--card-bg)] border border-[var(--border-soft)] rounded-[9px] cursor-pointer hover:text-[color:var(--brand)] hover:border-[var(--border-brand)]';

export const ALP_CHIP_ACTIVE =
  'text-[color:var(--brand)] bg-[var(--brand-bg)] border-[var(--alp-border-brand-6)] font-semibold';

export const ALP_TOOLBAR_RIGHT = 'flex items-center gap-[var(--space-12)] flex-none';

export const ALP_SEARCH =
  'w-auto flex-1 min-w-0 [@media(max-width:640px)]:w-full';

export const ALP_LAYOUT = 'flex-auto flex min-h-0';

export const ALP_SIDEBAR =
  'flex-none basis-[184px] w-[184px] box-border py-[18px] px-[var(--space-12)] bg-[var(--alp-surface-brand-6)] border-r border-[var(--alp-border-8)] overflow-auto';

export const ALP_SIDEBAR_STRONG =
  'flex items-center gap-[var(--space-8)] py-0 px-[var(--space-10)] pb-[14px] text-[14px] leading-5 text-[color:var(--alp-text-2)]';

export const ALP_SIDEBAR_SECTION =
  'mt-[var(--space-12)] pt-[var(--space-12)] border-t border-[var(--alp-border-8)]';

export const ALP_SIDEBAR_SECTION_STRONG =
  'flex items-center gap-[var(--space-8)] py-0 px-[var(--space-10)] pb-[var(--space-6)] text-[14px] leading-5 text-[color:var(--alp-text-2)]';

export const ALP_SIDEBAR_NAV = 'flex flex-col gap-[var(--space-4)]';

export const ALP_SIDEBAR_SECTION_NAV = 'gap-[1px]';

export const ALP_SIDEBAR_BUTTON =
  'flex items-center justify-between gap-[var(--space-8)] min-h-[38px] py-0 px-[var(--space-12)] text-left text-[13px] font-inherit text-[color:var(--alp-text-9)] bg-transparent border-0 rounded-[10px] cursor-pointer hover:text-[color:var(--brand)] hover:bg-[var(--alp-surface-brand-3)]';

export const ALP_SIDEBAR_BUTTON_ACTIVE =
  'text-[color:var(--brand)] bg-[var(--card-bg)] font-semibold shadow-[0_4px_14px_rgb(43_45_83_/_0.0706)]';

export const ALP_SIDEBAR_BUTTON_SECTION =
  'min-h-[31px] py-0 px-[var(--space-10)] text-[12px]';

export const ALP_SIDEBAR_BUTTON_ACTIVE_COUNT =
  'text-[color:var(--brand)] bg-[var(--brand-bg)]';

export const ALP_SIDEBAR_BUTTON_SPAN = 'min-w-0 overflow-hidden text-ellipsis whitespace-nowrap';

export const ALP_SIDEBAR_COUNT =
  'flex-none min-w-[20px] py-[1px] px-[var(--space-6)] rounded-[var(--radius-pill)] text-[color:var(--alp-text-10)] bg-[var(--surface-4)] text-[12px] font-medium leading-4 text-center not-italic';

export const ALP_MAIN = 'flex-auto min-w-0 min-h-0 flex flex-col';

export const ALP_CONTENT =
  'flex-auto min-h-[280px] py-[var(--space-20)] px-[26px] pb-[var(--space-24)] overflow-auto [@media(max-width:640px)]:py-[var(--space-20)] [@media(max-width:640px)]:px-[var(--space-16)] [@media(max-width:640px)]:pb-[var(--space-24)]';

export const ALP_STATE =
  'flex flex-col justify-center items-center gap-[var(--space-10)] min-h-[280px] text-[color:var(--alp-text-9)] text-[13px]';

export const ALP_GRID =
  'grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-[14px]';

export const ALP_CARD =
  'relative flex flex-col min-w-0 p-0 h-auto text-left text-[color:var(--alp-text-3)] bg-[var(--card-bg)] border border-[var(--alp-border-6)] rounded-[var(--radius-card)] cursor-pointer overflow-hidden transition-[border-color_box-shadow_transform] duration-[0.18s] hover:not-disabled:border-[var(--alp-border-brand-5)] hover:not-disabled:-translate-y-0.5 hover:not-disabled:shadow-[0_7px_18px_rgb(85_70_216_/_0.1216)] disabled:opacity-45 disabled:cursor-default disabled:hover:border-[var(--alp-border-6)] disabled:hover:shadow-none disabled:hover:transform-none';

export const ALP_CARD_SELECTED =
  'border-2 border-[var(--brand)] shadow-[0_0_0_3px_rgb(85_70_216_/_0.1098)]';

export const ALP_COVER =
  'relative block w-full aspect-square bg-[var(--surface-4)] overflow-hidden';

export const ALP_COVER_IMG = 'block w-full h-full object-cover';

export const ALP_COVER_PLACEHOLDER =
  'block w-full h-full bg-[linear-gradient(100deg,var(--surface-4)_30%,var(--surface-1)_50%,var(--surface-4)_70%)] bg-[length:200%_100%] animate-[alp-cover-shimmer_1.4s_ease-in-out_infinite] motion-reduce:animate-none';

export const ALP_ORIGIN_BADGE =
  'absolute top-2 left-2 py-[var(--space-2)] px-[7px] rounded-[var(--radius-pill)] text-[color:var(--card-bg)] text-[12px] font-semibold leading-4 whitespace-nowrap shadow-[0_1px_4px_rgb(17_24_39_/_0.24)]';

export const ALP_ORIGIN_BADGE_ORIGINAL = 'bg-[color-mix(in_srgb,var(--brand)_88%,transparent)]';

export const ALP_ORIGIN_BADGE_GENERATED = 'bg-[color-mix(in_srgb,var(--text-strong)_72%,transparent)]';

export const ALP_CHECK =
  'absolute top-2 right-2 w-6 h-6 grid place-items-center rounded-full bg-[var(--brand)] text-[color:var(--card-bg)] text-[13px] leading-none shadow-[0_2px_8px_rgb(38_31_117_/_0.251)]';

export const ALP_CAPABILITY =
  'absolute bottom-2 left-2 max-w-[calc(100%-16px)] py-[var(--space-2)] px-[7px] rounded-[var(--radius-pill)] text-[color:var(--brand)] bg-[color-mix(in_srgb,var(--card-bg)_90%,transparent)] text-[12px] font-semibold leading-4 shadow-[0_1px_4px_rgb(17_24_39_/_0.18)] backdrop-blur-[4px] overflow-hidden text-ellipsis whitespace-nowrap';

export const ALP_FOOTER =
  'flex-none flex items-center justify-between gap-[var(--space-16)] py-[14px] px-[26px] pb-[18px] text-[12px] text-[color:var(--alp-text-9)] border-t border-[var(--alp-border-8)]';

export const ALP_FOOTER_INFO = 'flex items-center gap-[var(--space-10)]';

export const ALP_CLEAR =
  'border-0 bg-transparent p-0 text-[12px] font-inherit text-[color:var(--brand)] cursor-pointer hover:underline';

export const ALP_FOOTER_ACTIONS = 'flex items-center gap-[var(--space-10)]';

export const ALP_BTN =
  'h-9 px-[var(--space-16)] rounded-[9px] text-[13px] font-inherit cursor-pointer border border-transparent';

export const ALP_BTN_CANCEL =
  'text-[color:var(--alp-text-5)] bg-[var(--card-bg)] border-[var(--border-1)] hover:bg-[var(--surface-6)] hover:border-[var(--alp-border-1)]';

export const ALP_BTN_CONFIRM =
  'text-[color:var(--card-bg)] bg-[var(--brand)] border-[var(--brand)] hover:not-disabled:bg-[var(--alp-surface-brand-1)] disabled:text-[color:var(--alp-text-12)] disabled:cursor-not-allowed disabled:bg-[var(--alp-surface-1)] disabled:border-[var(--alp-border-2)]';
