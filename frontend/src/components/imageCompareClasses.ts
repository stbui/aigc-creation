/**
 * ImageCompare 的类串 —— 原 `./ImageCompare.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。
 * 结果图作为底层撑开高度，原图按 clip-path 叠在左侧；range 铺满整张图，
 * 鼠标 / 触屏都能拖动分割线。
 */

export const ICMP_FRAME =
  'relative m-0 w-full touch-none overflow-hidden bg-[var(--surface-5)] select-none';

export const ICMP_AFTER = 'pointer-events-none block h-auto w-full';

export const ICMP_BEFORE =
  'pointer-events-none absolute inset-0 overflow-hidden [&_img]:absolute [&_img]:inset-0 [&_img]:size-full [&_img]:object-contain';

const ICMP_LABEL_BASE =
  'pointer-events-none absolute top-3.5 z-[4] rounded-[var(--radius-card)] bg-[rgba(38,42,52,0.58)] px-1 py-[9px] text-xs leading-none text-[color:var(--card-bg)]';

export const ICMP_BEFORE_LABEL = `${ICMP_LABEL_BASE} left-3.5`;
export const ICMP_AFTER_LABEL = `${ICMP_LABEL_BASE} right-3.5`;

export const ICMP_LINE =
  'pointer-events-none absolute top-0 bottom-0 z-[3] w-0.5 -translate-x-px bg-[var(--card-bg)] shadow-[0_0_0_1px_rgba(38,42,52,0.14),0_0_10px_rgba(0,0,0,0.22)] before:absolute before:top-1/2 before:left-1/2 before:grid before:size-7 before:-translate-x-1/2 before:-translate-y-1/2 before:place-items-center before:rounded-full before:bg-[var(--card-bg)] before:text-[17px] before:font-semibold before:leading-none before:text-[color:var(--brand)] before:shadow-[0_2px_8px_rgba(0,0,0,0.18)] before:content-["‹›"]';

export const ICMP_RANGE =
  'absolute inset-0 z-[5] m-0 h-full w-full cursor-ew-resize touch-none appearance-none border-0 p-0 opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:appearance-none';
