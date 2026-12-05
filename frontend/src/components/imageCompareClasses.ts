/**
 * ImageCompare 的类串 —— 原 `./ImageCompare.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。
 * 结果图作为底层撑开高度，原图按 clip-path 叠在左侧；range 铺满整张图，
 * 鼠标 / 触屏都能拖动分割线。
 */

/**
 * Transparent results must remain transparent in the DOM preview. The checkerboard
 * is only a presentation layer on the frame; it is never painted into either image.
 */
export const ICMP_FRAME =
  'relative m-0 w-full touch-none overflow-hidden bg-[var(--card-bg)] bg-[linear-gradient(45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(-45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,var(--media-checker-mark)_75%),linear-gradient(-45deg,transparent_75%,var(--media-checker-mark)_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0] select-none';

/** 普通结果卡用文档流底图撑开容器高度。 */
export const ICMP_AFTER = 'pointer-events-none block h-auto w-full';

/** 固定比例画布用绝对定位底图填满画布。 */
export const ICMP_AFTER_FILL =
  'pointer-events-none absolute inset-0 size-full object-contain';

export const ICMP_BEFORE =
  'pointer-events-none absolute inset-0 overflow-hidden [&_img]:absolute [&_img]:inset-0 [&_img]:size-full [&_img]:object-contain';

const ICMP_LABEL_BASE =
  'pointer-events-none absolute top-3.5 z-[4] rounded-[var(--radius-card)] bg-[var(--media-overlay-chip-soft)] px-1 py-[9px] text-xs leading-none text-[color:var(--card-bg)]';

export const ICMP_BEFORE_LABEL = `${ICMP_LABEL_BASE} left-3.5`;
export const ICMP_AFTER_LABEL = `${ICMP_LABEL_BASE} right-3.5`;

export const ICMP_LINE =
  'pointer-events-none absolute top-0 bottom-0 z-[3] w-0.5 -translate-x-px bg-[var(--card-bg)] shadow-[var(--shadow-media-compare)] before:absolute before:top-1/2 before:left-1/2 before:grid before:size-7 before:-translate-x-1/2 before:-translate-y-1/2 before:place-items-center before:rounded-full before:bg-[var(--card-bg)] before:text-[17px] before:font-semibold before:leading-none before:text-[color:var(--brand)] before:shadow-[var(--shadow-1)] before:content-["‹›"]';

export const ICMP_RANGE =
  'absolute inset-0 z-[5] m-0 h-full w-full cursor-ew-resize touch-none appearance-none border-0 p-0 opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:appearance-none';
