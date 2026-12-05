/** 画布系工具页（局部重绘 / 去除水印 / 一键抠图）的共享上传区皮肤。 */

/* ── 上传区皮肤 ─────────────────────────────────────────────────────────
 * 三页共用同一段底色 / 虚线边 / 单图缩略尺寸原子；差异只在「有图」态：
 *   - 去水印用 `renderUploadPreview` 自带预览，上传区本身不再保留虚线框（只取 core）；
 *   - 局部重绘已有图为 `bg-card` 定高框（core + card）；
 *   - 一键抠图已有图为透明铺满、便于棋盘格透出（surface + thumb + plain）。
 * 选择器挂在 `ImageUploadArea` 的 `data-slot` / `data-filled` 状态槽位上，
 * 不依赖任何页面 class。
 */

const DROPZONE_SURFACE = 'bg-[var(--surface-5)]! border-[var(--tool-border-4)]! p-0! gap-2!';

const DROPZONE_PROMPT =
  '[&>[data-slot=image-upload-prompt]]:w-full [&>[data-slot=image-upload-prompt]]:min-h-0 [&>[data-slot=image-upload-prompt]]:gap-2';

const DROPZONE_SINGLE_THUMB =
  '[&_[data-slot=image-upload-thumbs][data-single]]:w-40! [&_[data-slot=image-upload-thumbs][data-single]]:max-w-full!';

/** 有图态：定高 `bg-card` 居中框（局部重绘） */
const DROPZONE_FILLED_CARD =
  '[&[data-filled]]:flex! [&[data-filled]]:h-40! [&[data-filled]]:min-h-40! [&[data-filled]]:items-center! [&[data-filled]]:justify-center! [&[data-filled]]:border-0! [&[data-filled]]:rounded-none [&[data-filled]]:bg-card! [&[data-filled]]:hover:border-0! [&[data-filled]]:hover:bg-card! [&[data-filled]]:hover:ring-0!';

/** 有图态：透明铺满、交给页面自定义预览（一键抠图，棋盘格透出） */
const DROPZONE_FILLED_PLAIN =
  '[&[data-filled]]:box-border [&[data-filled]]:h-40! [&[data-filled]]:min-h-40! [&[data-filled]]:p-0! [&[data-filled]]:border-0! [&[data-filled]]:rounded-none! [&[data-filled]]:bg-transparent! [&[data-filled]]:shadow-none! [&[data-filled]]:cursor-default! [&[data-filled]]:hover:border-0! [&[data-filled]]:hover:bg-transparent! [&[data-filled]]:hover:ring-0!';

/** 去水印：底色 + 提示 + 单图缩略，有图态交给 `renderUploadPreview`。 */
export const CANVAS_TOOL_DROPZONE = `${DROPZONE_SURFACE} ${DROPZONE_PROMPT} ${DROPZONE_SINGLE_THUMB}`;

/** 局部重绘：在 core 之上补定高 `bg-card` 预览框。 */
export const CANVAS_TOOL_DROPZONE_WITH_CARD = `${CANVAS_TOOL_DROPZONE} ${DROPZONE_FILLED_CARD}`;

/** 一键抠图：不保留提示行内边距，有图态透明铺满（棋盘格透出）。 */
export const CANVAS_TOOL_DROPZONE_WITH_PLAIN = `${DROPZONE_SURFACE} ${DROPZONE_SINGLE_THUMB} ${DROPZONE_FILLED_PLAIN}`;
