/**
 * 一键抠图的透明棋盘格皮肤。
 *
 * 抠图结果的「透明」语义由 24px 棋盘格表达；该 4 段 `linear-gradient` 串此前在
 * `MattingResultEditor`（结果编辑舞台）与 `background-remove/BackgroundSourcePreview`
 * （上传后原图预览）各写一遍。收成一份，改棋盘格尺寸 / 颜色不再两处漂移。
 *
 * 只用 `--media-checker-mark` token，不写裸 hex。
 */
export const MATTING_CHECKERBOARD =
  'bg-[var(--card-bg)] bg-[linear-gradient(45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(-45deg,var(--media-checker-mark)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,var(--media-checker-mark)_75%),linear-gradient(-45deg,transparent_75%,var(--media-checker-mark)_75%)] bg-[length:24px_24px] bg-[position:0_0,0_12px,12px_-12px,-12px_0]';
