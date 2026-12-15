/**
 * ImageLightbox 组件样式 —— 原 `./ImageLightbox.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - 条件类名（`.is-zoomed` / `.is-dragging` / `.is-pinching` / `.is-quarter-turn`）在组件层表达
 *   - 设计令牌一律消费 `var(--*)`
 *   - 媒体查询用闭区间 `[@media(max-width:640px)]:`
 *   - `:has()` 伪类用任意变体 `[&:has(...)]:`
 */

export const IV_ROOT =
  'fixed inset-0 z-[900] flex flex-col bg-[var(--viewer-bg)] animate-[img-viewer-fade_160ms_ease-out] overscroll-none';

export const IV_CLOSE =
  'absolute top-4 right-4 z-[3] grid place-items-center w-9 h-9 p-0 border-0 rounded-full bg-[var(--viewer-control-bg)] text-[color:var(--card-bg)] cursor-pointer transition-[background_0.15s,transform_0.15s] hover:bg-[var(--viewer-control-hover)] focus-visible:bg-[var(--viewer-control-hover)] active:scale-[0.94]';

export const IV_NAV =
  'absolute top-1/2 z-[3] grid place-items-center w-11 h-11 p-0 border-0 rounded-full bg-[var(--viewer-control-bg)] text-[color:var(--card-bg)] cursor-pointer -translate-y-1/2 transition-[background_0.15s,transform_0.15s] hover:bg-[var(--viewer-control-hover)] focus-visible:bg-[var(--viewer-control-hover)] [@media(max-width:640px)]:top-auto [@media(max-width:640px)]:bottom-20 [@media(max-width:640px)]:transform-none [@media(max-width:640px)]:w-[38px] [@media(max-width:640px)]:h-[38px]';

export const IV_NAV_PREV = 'left-5 [@media(max-width:640px)]:left-3';
export const IV_NAV_NEXT = 'right-5 [@media(max-width:640px)]:right-3';

export const IV_STAGE =
  'flex-1 min-h-0 grid place-items-center py-[56px] px-[84px] pb-[72px] overflow-hidden cursor-default [container-type:size] [touch-action:none] relative [@media(max-width:640px)]:py-[52px] [@media(max-width:640px)]:px-[var(--space-12)] [@media(max-width:640px)]:pb-[104px]';

export const IV_STAGE_ZOOMED = 'cursor-grab';
export const IV_STAGE_DRAGGING = 'cursor-grabbing';
export const IV_STAGE_PINCHING = 'cursor-grabbing';

export const IV_IMG =
  'min-w-0 min-h-0 max-w-[100cqw] max-h-[100cqh] object-contain block rounded-0 [transform-origin:center_center] [will-change:transform] [user-select:none] [-webkit-user-drag:none] cursor-zoom-in opacity-0 transition-opacity duration-200 motion-reduce:transition-none';

export const IV_IMG_LOADED = 'opacity-100';

export const IV_IMG_QUARTER_TURN =
  'max-w-[100cqh]! max-h-[100cqw]!';

export const IV_HINT =
  'absolute top-1/2 left-1/2 inline-flex items-center gap-[var(--space-8)] py-[var(--space-6)] px-[14px] rounded-full bg-[var(--viewer-control-muted)] text-[color:var(--viewer-text-muted)] text-xs pointer-events-none -translate-x-1/2 -translate-y-1/2';

export const IV_SPINNER =
  'w-3.5 h-3.5 border-2 border-[color:var(--viewer-control-border)] border-t-[color:var(--viewer-text)] rounded-full animate-[img-viewer-spin_0.75s_linear_infinite]';

export const IV_FAILED =
  'absolute top-1/2 left-1/2 flex flex-col items-center gap-[var(--space-8)] w-[min(360px,calc(100%-48px))] py-[var(--space-20)] rounded-[var(--radius-card)] bg-[var(--viewer-control-muted)] text-[color:var(--viewer-text-soft)] text-xs text-center -translate-x-1/2 -translate-y-1/2 cursor-default';

export const IV_FAILED_STRONG =
  'text-[color:var(--card-bg)] text-sm';

export const IV_FAILED_BUTTON =
  'h-7 px-[var(--space-16)] border-0 rounded-full bg-[var(--brand)] text-[color:var(--card-bg)] text-xs cursor-pointer hover:bg-[var(--brand-hover)]';

export const IV_BAR =
  'absolute left-1/2 bottom-5 -translate-x-1/2 flex items-center justify-center flex-wrap gap-[var(--space-16)] row-gap-[var(--space-4)] w-max max-w-[calc(100%-32px)] py-[var(--space-6)] px-[var(--space-8)] pl-[var(--space-16)] rounded-full bg-[var(--viewer-control-muted)] backdrop-blur-[12px] text-[color:var(--viewer-text)] text-xs [@media(max-width:640px)]:bottom-3 [@media(max-width:640px)]:gap-[var(--space-10)] [@media(max-width:640px)]:pl-[var(--space-12)] [@media(max-width:640px)]:w-[calc(100%-24px)] [@media(max-width:640px)]:max-w-none [@media(max-width:640px)]:rounded-[18px]';

export const IV_META =
  'min-w-0 max-w-[min(420px,36vw)] whitespace-nowrap overflow-hidden text-ellipsis [@media(max-width:640px)]:hidden';

export const IV_ZOOM =
  'inline-flex items-center gap-[var(--space-2)] py-0 px-[var(--space-4)] rounded-full bg-[var(--viewer-control-muted)] flex-none';

export const IV_ZOOM_BUTTON =
  'grid place-items-center h-[26px] min-w-[26px] py-0 px-0 border-0 rounded-full bg-transparent text-inherit text-xs cursor-pointer hover:not-disabled:bg-[var(--viewer-control-muted-hover)] disabled:opacity-35 disabled:cursor-not-allowed';

export const IV_ZOOM_VALUE =
  'min-w-[46px] font-[tabular-nums]';

export const IV_ROTATE =
  'grid place-items-center w-7 h-7 py-0 px-0 border border-[var(--viewer-control-border)] rounded-full bg-[var(--viewer-control-muted)] text-[color:var(--viewer-text)] cursor-pointer flex-none hover:not-disabled:border-[var(--viewer-control-border-hover)] hover:not-disabled:bg-[var(--viewer-control-muted-hover)] hover:not-disabled:text-[color:var(--card-bg)] focus-visible:border-[var(--viewer-control-border-hover)] focus-visible:bg-[var(--viewer-control-muted-hover)] focus-visible:text-[color:var(--card-bg)]';

export const IV_DOWNLOAD =
  'inline-flex items-center gap-[5px] h-7 px-3.5 rounded-full bg-[var(--brand)] text-[color:var(--card-bg)] text-xs no-underline whitespace-nowrap flex-none hover:bg-[var(--brand-hover)] [@media(max-width:640px)]:w-7 [@media(max-width:640px)]:px-0 [@media(max-width:640px)]:justify-center';

export const IV_DOWNLOAD_TEXT =
  '[@media(max-width:640px)]:hidden';

export const IV_ACTION =
  'inline-flex items-center gap-[5px] h-7 py-0 px-[var(--space-10)] border border-[var(--viewer-control-border)] rounded-full bg-[var(--viewer-control-muted)] text-[color:var(--viewer-text)] text-xs whitespace-nowrap cursor-pointer flex-none hover:not-disabled:border-[var(--viewer-control-border-hover)] hover:not-disabled:bg-[var(--viewer-control-muted-hover)] hover:not-disabled:text-[color:var(--card-bg)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--viewer-focus)] focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-wait';

export const IV_ACTION_DANGER =
  'hover:not-disabled:border-[var(--viewer-danger-border)] hover:not-disabled:bg-[var(--viewer-danger-bg)] hover:not-disabled:text-[color:var(--danger-soft-bg)]';

export const IV_ACTION_SPAN =
  '[@media(max-width:640px)]:hidden';

export const IV_PROMPT =
  'absolute left-1/2 bottom-[72px] z-[4] w-[min(720px,calc(100%-32px))] max-h-[min(40vh,320px)] py-[14px] px-[var(--space-16)] overflow-y-auto border border-[var(--viewer-control-border)] rounded-[var(--radius-card)] bg-[var(--viewer-surface)] text-[color:var(--viewer-text)] -translate-x-1/2 backdrop-blur-[12px] [@media(max-width:640px)]:bottom-[90px] [@media(max-width:640px)]:max-h-[min(36vh,280px)]';

export const IV_PROMPT_HEAD =
  'flex items-center justify-between gap-[var(--space-16)] mb-[var(--space-8)]';

export const IV_PROMPT_HEAD_STRONG =
  'text-[13px] text-[color:var(--card-bg)]';

export const IV_PROMPT_HEAD_BUTTON =
  'inline-flex items-center gap-[var(--space-4)] h-[26px] py-0 px-[var(--space-10)] border-0 rounded-full bg-[var(--viewer-control-bg)] text-inherit text-xs cursor-pointer hover:bg-[var(--viewer-control-hover)]';

export const IV_PROMPT_P =
  'm-0 text-xs leading-5 whitespace-pre-wrap break-anywhere';
