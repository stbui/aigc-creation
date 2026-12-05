/**
 * 画布舞台 / 遮罩 / 工具栏 / 底部操作条 / 标注卡 / 结果舞台样式 ——
 * 原 `./styles/redraw.css` 转为 Tailwind。局部重绘与去水印两个页面共用
 * 同一套 DOM（`MaskPainter` 与 `WatermarkMaskEditor` 渲染同构画布），
 * 皮肤只能有一份：放在组件层，由渲染方各自带上，不再依赖某个页面路由
 * 的样式表是否已加载。
 *
 * 关键语义保留：
 *   - 底图不设 max-height / object-fit：任何缩放都会让「显示尺寸 ≠ 布局尺寸」，
 *     画布坐标换算失去基准（遮罩只铺满显示尺寸）。
 *   - 选中态用 Tailwind 类而非 `.active`
 *   - 媒体查询用闭区间 `[@media(max-width:900px)]:`
 *   - 「按原图比例布局」分别由 `RD_LOCAL_CANVAS_WRAP`（标注）与
 *     `RD_RESULT_CANVAS_WRAP`（结果）承担，不再依赖 `.pk-workspace.local-redraw-page` 后代选择器
 *   - `data-testid`：e2e 查询画布骨架不再依赖 class 名
 */

/* ── 遮罩画布（MaskPainter / WatermarkMaskEditor 共用） ──────────────── */

export const RD_MASK_STAGE =
  'relative mt-[10px] overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] leading-none';

export const RD_MASK_TRANSFORM = 'origin-[0_0] w-full h-full';

/** 变换层：让内层按内容收缩，不把舞台撑到全宽 */
export const RD_MASK_TRANSFORM_FITTED = 'inline-block max-w-full';

/** 交互层：铺满显示尺寸，触屏涂抹时不要触发页面滚动 */
export const RD_MASK_OVERLAY = 'absolute inset-0 z-1 h-full w-full touch-none cursor-crosshair';

export const RD_MASK_OVERLAY_HAND = 'cursor-grab active:cursor-grabbing';

/** 遮罩底图：fill 拉伸到与标注层严格重合，不用 contain（见文件头注） */
export const RD_FRAME_IMAGE = 'absolute inset-0 block size-full! object-fill select-none';

/* ── 画布骨架（局部重绘标注 / 去水印编辑 / 结果） ────────────────────── */

export const RD_PAGE_STAGE =
  'relative flex h-full w-full min-w-0 min-h-0 items-center justify-center overflow-hidden rounded-[var(--radius-panel)] max-[1200px]:min-h-[720px]';

/** 顶部工具栏浮层与底部操作条容器 */
export const RD_STAGE_TOPBAR =
  'absolute top-0 left-0 z-5 flex min-h-10 w-full items-center justify-center';

/**
 * 舞台主体铺满画布区域；顶栏与底栏都是 absolute 浮层，不参与 flex 排版。
 * 若改成普通 flex 子项，舞台没有非绝对内容可分配高度，内部 size-full
 * 画布会计算成 0 高度，上传图片后右侧只剩空白。
 */
export const RD_STAGE_MAIN = 'absolute inset-0 flex items-center justify-center';

/**
 * 结果舞台右上角的动作组（「重新标注」「重新生成」）。
 * 按钮皮肤原本由 `.pk-workspace.local-redraw-page .stage-actions button` 提供，
 * 现在挂在容器上用 `[&_button]:` / `[&_a]:` 后代变体，页面传入的
 * `className="tool-result-action"` 按钮无需再各自带皮肤。
 */
export const RD_STAGE_ACTIONS =
  'flex items-center gap-2 ml-0 [&_button]:box-border [&_button]:inline-flex [&_button]:h-8 [&_button]:cursor-pointer [&_button]:items-center [&_button]:justify-center [&_button]:gap-1 [&_button]:rounded-[var(--radius-control)] [&_button]:border [&_button]:border-[var(--brand)] [&_button]:bg-[var(--card-bg)] [&_button]:px-[10px] [&_button]:text-xs [&_button]:leading-[18px] [&_button]:text-[color:var(--brand)] [&_button:hover:not(:disabled)]:bg-[var(--brand-bg)] [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a]:box-border [&_a]:inline-flex [&_a]:h-8 [&_a]:cursor-pointer [&_a]:items-center [&_a]:justify-center [&_a]:gap-1 [&_a]:rounded-[var(--radius-control)] [&_a]:border [&_a]:border-[var(--brand)] [&_a]:bg-[var(--card-bg)] [&_a]:px-[10px] [&_a]:text-xs [&_a]:leading-[18px] [&_a]:text-[color:var(--brand)] [&_a]:no-underline [&_a:hover]:bg-[var(--brand-bg)]';

/* ── 工具栏与底部操作条按钮 ─────────────────────────────────────────── */

/** 工具栏画笔滑块容器 */
export const RD_TOOL_BRUSH = 'ml-4! inline-flex items-center gap-1.5';

export const RD_TOOL_DIVIDER = 'mx-0! h-4 w-px flex-none bg-[var(--border)]';

export const RD_TOOL_BTN =
  'inline-flex h-[30px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border-0 bg-transparent p-1! text-xs leading-[18px] text-[color:var(--text-5)] hover:not-disabled:text-[color:var(--brand)] hover:not-disabled:bg-[var(--brand-bg)] disabled:cursor-not-allowed! disabled:opacity-45!';

export const RD_TOOL_ACTIVE =
  'text-[color:var(--brand)]! bg-[var(--brand-bg)]! shadow-[inset_0_0_0_1px_var(--brand-light)]!';

export const RD_FOOTER_BTN =
  'inline-flex h-[28px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border-0 bg-transparent p-0 text-xs text-[color:var(--text-5)] hover:not-disabled:text-[color:var(--brand)] hover:not-disabled:bg-[var(--brand-bg)] disabled:cursor-not-allowed! disabled:opacity-45!';

export const RD_FOOTER_DISABLED = 'cursor-not-allowed! opacity-45!';

export const RD_ZOOM_BTN = 'w-[28px]! justify-center! p-0!';

/* ── 标注卡 ─────────────────────────────────────────────────────────── */

export const RD_PROMPT =
  'relative flex flex-col gap-2 rounded-[var(--radius-control)] bg-[var(--tool-surface-12)] p-4';

export const RD_PROMPT_LABEL = 'inline-flex items-center gap-2 text-sm text-[color:var(--wb-text)]';

export const RD_PROMPT_DOT_PENDING = 'border-[var(--text-desc)]!';

/** 参考图上传位：卡内横排，与标注描述同一行 */
export const RD_PROMPT_TOOLS = 'flex items-center gap-2 mt-1.5';

/** 删除标注按钮：悬停标注卡才显形 */
export const RD_REMOVE_ANNOTATION =
  'absolute -top-[9px] -right-[9px] z-[3] grid size-[18px] cursor-pointer place-items-center rounded-full border-0 bg-[var(--wb-flow-income-bg)] p-0 text-[color:var(--brand)] opacity-0 shadow-[var(--shadow-brand-1)] transition-[opacity,transform,background-color] duration-[0.15s] scale-[0.82] group-hover:opacity-100 group-hover:[pointer-events:auto] group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:[pointer-events:auto] group-focus-within:scale-100 focus-visible:opacity-100 focus-visible:[pointer-events:auto] focus-visible:scale-100 hover:not-disabled:text-[color:var(--text-brand-1)] hover:not-disabled:bg-[var(--tool-surface-brand-1)]';

/** 结果舞台：按原图比例布局，宽度受可用宽高共同约束 */
export const RD_RESULT_STAGE =
  'relative flex min-h-0 flex-1 flex-col items-stretch justify-start gap-0! overflow-hidden! rounded-[var(--radius-panel)] bg-[var(--page-bg)] p-0! max-[900px]:min-h-[720px]';

/** 结果舞台的画布容器：宽度受可用宽高共同约束，并按 `--redraw-image-aspect` 锁原图比例 */
export const RD_RESULT_CANVAS_WRAP =
  'relative flex-none! flex aspect-[var(--redraw-image-aspect)] items-center justify-center overflow-hidden max-h-full max-w-full w-[min(680px,calc(100%_-_80px),calc((100vh_-_var(--workspace-topbar-height)_-_144px)*var(--redraw-image-aspect)))]! max-[900px]:w-[min(600px,calc(100%_-_24px))]!';

/** 局部重绘标注画布容器：宽度由 `--redraw-canvas-w` 定值，高度锁原图比例 */
export const RD_LOCAL_CANVAS_WRAP =
  'relative flex-none! flex items-center justify-center overflow-hidden w-[var(--redraw-canvas-w)]! max-w-full max-h-full aspect-[var(--redraw-image-aspect)] max-[900px]:w-[600px] max-[900px]:max-w-[calc(100%_-_24px)]';

/** 局部重绘舞台（原 `.pk-source-pane.redraw-stage` + 页面级覆盖）：底色 page-bg，无内边距 */
export const RD_LOCAL_STAGE =
  'relative flex flex-1 items-center justify-center gap-0! min-h-0 overflow-hidden! rounded-[var(--radius-panel)] bg-[var(--page-bg)] p-0! max-[900px]:min-h-[720px]';

/** 局部重绘顶栏：≤1200 收窄并居中，≤900 再收一层 */
export const RD_LOCAL_TOPBAR =
  'absolute top-0 left-0 z-5 flex min-h-10 w-full items-center justify-center max-[1200px]:left-1/2 max-[1200px]:w-[calc(100%_-_32px)] max-[1200px]:-translate-x-1/2 max-[900px]:w-[calc(100%_-_24px)]';

/** 结果预览按钮与图片：铺满容器，点击打开大图查看器 */
export const RD_RESULT_PREVIEW = 'block h-full w-full cursor-zoom-in border-0 bg-transparent p-0';

export const RD_RESULT_IMAGE = 'block h-full w-full object-contain';

/** 下载按钮：悬浮在结果右下角，暗底白边 */
export const RD_RESULT_DOWNLOAD =
  'absolute right-[10px] bottom-[10px] z-[6] grid size-[34px] place-items-center rounded-full border border-[var(--media-overlay-control-border)] bg-[var(--media-overlay-control-strong)] text-[color:var(--on-brand)] no-underline shadow-[var(--shadow-2)] transition-[background,transform] duration-[0.16s] hover:bg-[var(--brand)] hover:translate-y-[-1px] hover:text-[color:var(--on-brand)] hover:outline-none focus-visible:bg-[var(--brand)] focus-visible:outline-none';

/* ── 底部缩放读数 / 快捷键提示 ────────────────────────────────────────── */

export const RD_ZOOM_VALUE = 'text-center text-xs leading-none text-[color:var(--text-body)]';

export const RD_SHORTCUT_HINT =
  'absolute bottom-2 left-1/2 z-4 m-0 whitespace-nowrap text-center text-xs leading-normal! text-[color:var(--text-9)]! -translate-x-1/2';
