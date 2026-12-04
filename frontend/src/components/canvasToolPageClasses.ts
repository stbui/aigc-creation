/**
 * 画布系工具页（局部重绘 / 去除水印 / 一键抠图）的共享骨架皮肤。
 *
 * 这三页共用 `ToolShell` 的 `.pk-workspace` 根骨架，但画布中栏比产品系五页
 * 更宽、并带历史栏三栏与折叠态。此前 `PAGE_BASE` / `PAGE_COLUMNS` / `PAGE_MOBILE`
 * 在局部重绘与去水印两页各内联一份（逐字相同），上传区皮肤又在三页各写一份，
 * 改一处要抄三遍。收成单一事实源后，页面只表达自己的差异
 * （如去水印覆盖工具栏宽度、抠图去掉历史栏）。
 *
 * 与 `productToolPageClasses.ts` 对称：产品系是 432/1fr/192 三栏 + 上传后 160px
 * 居中等宽预览；画布系是 390/520/176 紧凑三栏（>1366）/ 420/1fr/192（1366 档）
 * / 折叠态 216 或者单列（≤900），上传后有图时收成定高预览框。
 *
 * 断点一律写 `max-[N+1px]`：这是 ≤N 的闭区间写法（docs/design/standards/responsive-layout.md §1.2）。
 * 颜色只用 token 变量，不写裸 hex。
 */

/** 页面根：高度取「视口减外壳」，铺满不被内容撑开 */
export const CANVAS_PAGE_BASE =
  'box-border min-h-0! p-4! gap-4! items-stretch! overflow-hidden! grid-rows-[minmax(0,1fr)]! bg-[var(--page-bg)] max-h-[calc(100vh_-_var(--workspace-topbar-height))]';

/** 三栏：输入 390 / 画布自适应（下限 520）/ 历史 176；1366 档收成 340-420，1200 收起历史列 */
export const CANVAS_PAGE_COLUMNS =
  'grid-cols-[390px_minmax(520px,1fr)_176px]! max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)_192px]! max-[1201px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!';

/** 历史栏收起态：宽屏保留第三列只隐藏列表，1366 档左栏收成 216，1200 让位 */
export const CANVAS_PAGE_COLUMNS_COLLAPSED =
  'grid-cols-[432px_minmax(560px,1fr)_192px]! max-[1367px]:grid-cols-[216px_minmax(0,1fr)_192px]! max-[1201px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!';

/** ≤900 单列文档流，保持页面根自身的内边距 */
export const CANVAS_PAGE_MOBILE =
  'max-[901px]:grid-cols-1! max-[901px]:mx-0! max-[901px]:mt-0! max-[901px]:mb-0! max-[901px]:h-auto max-[901px]:max-h-none max-[901px]:gap-3! max-[901px]:grid-rows-[auto]! max-[901px]:content-start max-[901px]:overflow-visible! max-[901px]:p-4';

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
