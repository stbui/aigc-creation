/**
 * 游客新人福利弹层（GuestPromoDialog）的类串 —— 原 `./GuestPromoDialog.css`
 * 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。复刻线上实拍 500×427 构图：
 * 位置用容器查询单位（`cqw`）表达，`@container` 由 art 块的
 * `@container-[inline-size]` 建立。
 *
 * 入场动画的 keyframes（`guest-promo-fade` / `guest-promo-enter`）留在
 * `ui/styles.css`（keyframes 无法用原子类表达）。
 */

/* ── 弹层局部令牌：遮罩与玻璃质感只服务本组件，不扩散成全局 token ── */
const GP_GLASS = 'rgb(255_255_255/0.4)';
const GP_GLASS_STRONG = 'rgb(255_255_255/0.6)';
const GP_GLASS_BORDER = 'rgb(255_255_255/0.5608)';
const GP_GLASS_INSET = 'rgb(255_255_255/0.6588)';
const GP_GLOW = 'rgb(95_100_255/0.2392)';

export const GP_OVERLAY =
  'fixed inset-0 z-[1500] flex items-center justify-center bg-[rgb(15_18_30/0.6588)] p-4 animate-[guest-promo-fade_0.18s_ease-out] motion-reduce:animate-none max-[420px]:p-3';

export const GP_DIALOG =
  'relative w-[min(500px,100vw_-_24px)] animate-[guest-promo-enter_0.22s_ease-out] motion-reduce:animate-none';

export const GP_ART = '@container relative aspect-[500/427] w-full';

export const GP_ART_IMG =
  'block size-full object-contain select-none [-webkit-user-drag:none]';

export const GP_CLOSE =
  'absolute -top-8 right-0 z-[2] inline-flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgb(255_255_255/0.4)] p-0 text-[color:var(--card-bg)] transition-[background,transform] duration-150 hover:scale-[1.04] hover:bg-[rgb(255_255_255/0.6)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--card-bg)] motion-reduce:transition-none max-[420px]:-top-[30px]';

export const GP_TITLE =
  'absolute top-[13.6%] left-[15.8%] m-0 max-w-[75%] overflow-hidden text-[clamp(18px,5.2cqw,26px)] leading-[1.2] font-bold tracking-[0.02em] text-ellipsis whitespace-nowrap text-[color:var(--card-bg)] [text-shadow:0_2px_8px_rgba(52,58,166,0.16)]';

export const GP_COUNTDOWN =
  'absolute top-[22.8%] left-[15.8%] m-0 flex h-[5.6%] items-center gap-[1.5cqw] text-xs leading-[1.25] whitespace-nowrap text-[color:var(--card-bg)] [&_em]:font-normal [&_em]:not-italic [&_b]:font-normal [&_b]:not-italic [&_span]:inline-flex [&_span]:size-[4.8cqw] [&_span]:items-center [&_span]:justify-center [&_span]:rounded-[var(--radius-tag)] [&_span]:bg-[rgb(255_255_255/0.4)] [&_span]:leading-none [&_span]:text-[color:var(--brand)] [&_span]:tabular-nums [&_.guest-promo-days]:mr-[0.4cqw]';

export const GP_NOTE =
  'absolute top-[22.8%] left-[15.8%] m-0 flex h-[5.6%] items-center text-xs leading-[1.25] whitespace-nowrap text-[color:var(--card-bg)] opacity-[0.94]';

export const GP_BENEFITS =
  'absolute top-[36.8%] right-[2.5%] left-[68.2%] m-0 flex list-none flex-col gap-[2.2cqw] p-0 [&_li]:overflow-hidden [&_li]:text-[clamp(12px,3.15cqw,15.75px)] [&_li]:leading-[4.4cqw] [&_li]:text-ellipsis [&_li]:whitespace-nowrap [&_li]:text-[color:var(--text-2)]';

export const GP_CLAIM =
  `absolute bottom-[8.5%] left-[34%] flex w-[32%] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border p-0 font-[inherit] text-[clamp(12px,3.6cqw,18px)] font-medium leading-none no-underline text-[color:var(--card-bg)] transition-[filter,transform] duration-150 hover:-translate-y-px hover:brightness-[1.05] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--card-bg)] motion-reduce:transition-none h-[12%] border-[${GP_GLASS_BORDER}] bg-[linear-gradient(90deg,var(--surface-brand-3)_0%,var(--brand-light)_48%,var(--info-soft-bg)_100%)] shadow-[inset_0_1px_5px_${GP_GLASS_INSET},0_6px_18px_${GP_GLOW}]`;
