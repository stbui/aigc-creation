/**
 * 浮层（抽屉 / 弹窗 / 确认框）的公共皮肤。
 *
 * 四个浮层此前各抄一份「12px 圆角 + 1px 细线描边 + 零阴影 + 15px 标题」
 * 的类名，改一处尺寸就漏一处。现在只在这里维护一份，各浮层按需拼接：
 *
 *   - `OVERLAY_BACKDROP` → 传给 shadcn 原语的 `overlayClassName`；
 *   - `OVERLAY_SURFACE`  → 内容壳的底色 / 描边 / 内边距，尺寸与定位由调用方补；
 *   - `OVERLAY_HEADER` / `OVERLAY_TITLE` / `OVERLAY_DESC` / `OVERLAY_CLOSE`
 *     → 头部四件套，语义标签仍由各浮层自己决定（SheetTitle / DialogTitle …）；
 *   - `OVERLAY_FOOTER`   → 底部按钮条。
 */

/** 遮罩：25% 墨黑 + 1px 模糊，入场动画走 admin-backdrop-enter。 */
export const OVERLAY_BACKDROP =
  'admin-backdrop-enter bg-primary/25 backdrop-blur-[1px]';

/** 内容壳：白底、细线、12px 圆角、零阴影。不含 border，抽屉只保留左边线。 */
export const OVERLAY_SURFACE =
  'admin-portal admin-scope flex flex-col gap-0 overflow-hidden bg-card p-0 shadow-none outline-none';

export const OVERLAY_HEADER =
  'flex shrink-0 items-start justify-between gap-3 border-b border-border-row';

export const OVERLAY_TITLE = 'truncate text-[15px] font-semibold text-foreground';

export const OVERLAY_DESC = 'mt-0.5 text-pretty text-[12.5px] leading-5 text-muted-foreground';

export const OVERLAY_CLOSE =
  'shrink-0 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const OVERLAY_FOOTER =
  'flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border-row bg-surface-hover px-5 py-3';
