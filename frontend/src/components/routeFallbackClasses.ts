/**
 * 路由懒加载兜底骨架样式 —— 原 `./styles/route-fallback.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - `route-fallback-progress::after` 的进度线用伪元素实现；Tailwind 无伪元素类，
 *     这里把 ::after 的视觉拆成一个绝对定位的内层元素，由组件渲染。
 *   - keyframes `route-progress` / `route-shimmer` 由 `styles/base.css` 定义。
 *   - 媒体查询用闭区间 `[@media(max-width:...)]:`
 */

export const RF_ROOT =
  'relative flex min-h-[min(68vh,620px)] w-full flex-col items-center justify-center gap-[18px] px-6 py-12 max-[640px]:gap-4 max-[640px]:px-3 max-[640px]:py-8';

export const RF_PROGRESS =
  'absolute inset-x-0 top-0 h-[2px] overflow-hidden rounded-full bg-[var(--brand-bg)]';

export const RF_PROGRESS_BAR =
  'absolute inset-0 w-[38%] rounded-[inherit] bg-[linear-gradient(90deg,transparent,var(--brand),transparent)] animate-[route-progress_1.1s_ease-in-out_infinite]';

export const RF_SKELETON = 'w-[min(880px,100%)] flex flex-col gap-3';

export const RF_LINE =
  'block bg-[linear-gradient(100deg,var(--surface-1)_20%,var(--surface-6)_38%,var(--surface-1)_56%)] bg-[length:220%_100%] animate-[route-shimmer_1.35s_ease-in-out_infinite] h-[14px] rounded-[var(--radius-control)]';

export const RF_LINE_EYEBROW = 'w-[92px] h-3';

export const RF_LINE_TITLE = 'w-[min(320px,72%)] h-[30px] mt-[2px]';

export const RF_LINE_SUBTITLE = 'w-[min(470px,88%)] mb-4';

export const RF_GRID =
  'grid grid-cols-[repeat(3,minmax(0,1fr))] gap-4 max-[900px]:grid-cols-2 max-[640px]:grid-cols-1 max-[640px]:gap-3';

export const RF_CARD =
  'block min-h-[168px] rounded-[var(--radius-card)] bg-[linear-gradient(100deg,var(--surface-1)_20%,var(--surface-6)_38%,var(--surface-1)_56%)] bg-[length:220%_100%] shadow-[inset_0_0_0_1px_rgba(23,26,43,0.025)] animate-[route-shimmer_1.35s_ease-in-out_infinite] max-[640px]:min-h-[120px]';

export const RF_TIP = 'm-0 text-[color:var(--text-muted)] text-[13px] text-center';
