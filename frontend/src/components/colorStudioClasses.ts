/**
 * ColorStudio 组件样式 —— 原 `./ColorStudio.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - `:has()` 伪类用 Tailwind 任意变体 `[&:has(input[aria-invalid=true])]:`
 *   - 媒体查询用闭区间 `[@media(max-width:480px)]:`
 *   - CSS 变量 `accent-color` 用任意属性 `[accent-color:var(--brand)]`
 */

export const CS_ROOT = 'grid gap-[var(--space-12)]';

export const CS_PANEL =
  'grid gap-[var(--space-10)] p-[var(--space-12)] border border-[var(--border)] rounded-[var(--radius-card)] bg-[var(--surface)]';

export const CS_ROW = 'flex items-center gap-[var(--space-8)]';

export const CS_NATIVE =
  'relative flex-none w-9 h-9 p-0 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--card-bg)] overflow-hidden cursor-pointer';

export const CS_NATIVE_INPUT =
  'absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] opacity-0 cursor-pointer';

export const CS_NATIVE_Swatch =
  'absolute inset-1 rounded-[var(--radius-tag)] pointer-events-none';

export const CS_HEX =
  'flex-1 min-w-0 flex items-center gap-[var(--space-8)] h-9 px-[var(--space-10)] border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--card-bg)] [&:has(input[aria-invalid=true])]:border-[var(--tool-border-danger)] [&:has(input[aria-invalid=true])]:shadow-[0_0_0_2px_rgb(229_72_77_/_12%)]';

export const CS_HEX_LABEL = 'flex-none text-xs text-[color:var(--text-muted)]';

export const CS_HEX_INPUT =
  'min-w-0 flex-1 border-0 outline-none font-inherit tracking-[0.04em] text-[color:var(--text-body)] bg-transparent';

export const CS_HEX_ERROR = 'mt-[-2px] text-[color:var(--tool-text-danger)] text-xs leading-[16px]';

export const CS_EYEDROPPER =
  'flex-none w-9 h-9 grid place-items-center border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--card-bg)] text-[color:var(--text-muted)] cursor-pointer hover:not-disabled:border-[var(--brand-light)] hover:not-disabled:text-[color:var(--brand)] hover:not-disabled:bg-[var(--brand-bg)] disabled:opacity-42 disabled:cursor-not-allowed';

export const CS_SLIDER = 'grid gap-[var(--space-6)]';

export const CS_SLIDER_LABEL =
  'flex justify-between text-xs text-[color:var(--text-muted)]';

export const CS_SLIDER_VALUE = 'text-[color:var(--text-body)] font-medium';

export const CS_SLIDER_INPUT = 'w-full [accent-color:var(--brand)] [&[style*="--hue"]]:[accent-color:hsl(var(--hue)_85%_55%)]';

export const CS_PRESETS =
  'grid grid-cols-[repeat(12,minmax(0,1fr))] gap-[5px] [@media(max-width:480px)]:grid-cols-[repeat(6,minmax(0,1fr))]';

export const CS_PRESET_BTN =
  'aspect-square min-w-0 border border-[rgba(17,24,39,0.14)] rounded-full p-0 cursor-pointer';

export const CS_PRESET_BTN_ACTIVE =
  'shadow-[0_0_0_2px_var(--brand-bg),0_0_0_3px_var(--brand)]';

export const CS_ACTIONS =
  'flex items-center justify-between gap-[var(--space-8)]';

export const CS_CLEAR =
  'h-7 px-[var(--space-8)] inline-flex items-center gap-[var(--space-4)] border border-[var(--border)] rounded-[var(--radius-tag)] bg-[var(--card-bg)] text-[color:var(--text-muted)] text-xs cursor-pointer hover:border-[var(--brand-light)] hover:text-[color:var(--brand)] hover:bg-[var(--brand-bg)]';

export const CS_PREVIEW =
  'inline-flex items-center gap-[var(--space-6)] text-xs text-[color:var(--text-muted)]';

export const CS_PREVIEW_SWATCH =
  'w-[18px] h-[18px] rounded-full border border-[var(--border)] bg-[linear-gradient(45deg,var(--tool-surface-4)_25%,transparent_25%),linear-gradient(-45deg,var(--tool-surface-4)_25%,transparent_25%)] bg-[length:6px_6px]';
