/**
 * 游客新人福利弹层（GuestPromoDialog）的类串 —— 原 `./GuestPromoDialog.css`
 * 转为 Tailwind。
 *
 * 2026-12-02 去图片化：弹层改为纯内容布局，保留 500×427 的外部比例，
 * 方便桌面与窄屏之间平滑收缩。
 *
 * 入场动画的 keyframes（`guest-promo-fade` / `guest-promo-enter`）留在
 * `ui/styles.css`（keyframes 无法用原子类表达）。
 */

export const GP_OVERLAY =
  'fixed inset-0 z-[1500] flex items-center justify-center bg-[var(--overlay-mask-strong)] p-4 animate-[guest-promo-fade_0.18s_ease-out] motion-reduce:animate-none max-[481px]:p-3';

export const GP_DIALOG =
  'z-[1501] block max-w-none sm:max-w-none border-0 bg-transparent p-0 shadow-none w-[min(500px,100vw_-_24px)] animate-[guest-promo-enter_0.22s_ease-out] motion-reduce:animate-none';

export const GP_ART = 'relative aspect-[500/427] w-full';

export const GP_CLOSE =
  'absolute -top-9 right-0 z-[2] inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--on-brand)_35%,transparent)] bg-[color-mix(in_srgb,var(--on-brand)_14%,transparent)] p-0 text-[color:var(--on-brand)] transition-[background,transform] duration-150 hover:scale-[1.04] hover:bg-[color-mix(in_srgb,var(--on-brand)_24%,transparent)] focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--on-brand)] motion-reduce:transition-none max-[481px]:-top-10';

export const GP_TITLE =
  'm-0 mt-1 max-w-full overflow-hidden text-[clamp(26px,5.2vw,42px)] leading-[1.08] font-bold tracking-[-0.04em] text-ellipsis whitespace-nowrap text-[color:var(--on-brand)]';

export const GP_OFFER_LABEL =
  'm-0 text-xs font-semibold tracking-[0.18em] text-[color:color-mix(in_srgb,var(--on-brand)_72%,transparent)]';

export const GP_OFFER =
  'mt-3 mb-0 max-w-[280px] text-sm leading-5 text-[color:color-mix(in_srgb,var(--on-brand)_82%,transparent)]';

export const GP_COUNTDOWN =
  'mt-5 flex min-h-7 items-center gap-1.5 text-xs leading-none whitespace-nowrap text-[color:var(--on-brand)] [&_em]:font-medium [&_em]:not-italic [&_span]:inline-flex [&_span]:size-7 [&_span]:items-center [&_span]:justify-center [&_span]:rounded-[var(--radius-tag)] [&_span]:bg-[color-mix(in_srgb,var(--on-brand)_88%,transparent)] [&_span]:leading-none [&_span]:text-[color:var(--brand)] [&_span]:tabular-nums [&_.guest-promo-days]:mr-1';

export const GP_NOTE = 'mt-5 mb-0 text-xs leading-5 text-[color:var(--on-brand)] opacity-[0.88]';

export const GP_SUBTITLE = 'mt-auto mb-3 text-xs leading-5 text-[color:var(--text-muted)]';

export const GP_BENEFITS =
  'grid list-none grid-cols-2 gap-x-4 gap-y-3 m-0 p-0 [&_li]:flex [&_li]:min-w-0 [&_li]:items-center [&_li]:gap-2 [&_li]:overflow-hidden [&_li]:text-xs [&_li]:leading-5 [&_li]:text-ellipsis [&_li]:whitespace-nowrap [&_li]:text-[color:var(--text-body)] max-[481px]:gap-x-2 max-[481px]:gap-y-2';

export const GP_BENEFIT_ICON =
  'inline-flex size-5 flex-none items-center justify-center rounded-full bg-[var(--brand-bg)] text-[color:var(--brand)]';

export const GP_CLAIM =
  'mt-auto inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border-0 p-0 font-[inherit] text-sm font-semibold leading-none no-underline text-[color:var(--on-brand)] transition-[filter,transform] duration-150 hover:-translate-y-px hover:brightness-[1.05] active:translate-y-0 focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--brand)] motion-reduce:transition-none bg-[linear-gradient(100deg,var(--surface-brand-1)_0%,var(--brand)_52%,var(--brand-gradient-end)_100%)] shadow-[var(--shadow-brand-2)]';
