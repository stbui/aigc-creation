/**
 * 局部重绘页面的复用组件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `local-redraw/` 下的文件不从 `src/components` 直接取东西, 一律经由本文件 ——
 * 页面用到的共享控件集中可见, 替换或加埋点只改一处。
 * 目录内新增共享组件引用时在这里补一行 re-export。
 *
 * 第三方库 (lucide-react) 不经本文件 —— 它们不是本项目的共享控件。
 * 本页自己的画布组件直接以 `MaskPainter` 具名文件存在, 同样不经本文件。
 */

/** 工具页骨架、表单栏与结果栏 */
export { SplitPanel } from '../../components/SplitPanel';
export {
  ToolTrailingContext,
  type ToolAsset,
  type ToolResult,
  type UploadSpec,
} from '../../components/toolShellTypes';
/** 结果舞台、原图对比与媒体渲染 */
export { ImageCompare } from '../../components/ImageCompare';
export { ResultMedia } from '../../components/ResultMedia';
export { ToolEmptyState, ToolGeneratingState } from '../../components/ToolEmptyState';
/** 画布舞台、工具栏、标注卡与结果舞台的类串（画布系工具页共享皮肤） */
export {
  RD_FOOTER_BTN,
  RD_FRAME_IMAGE,
  RD_LOCAL_CANVAS_WRAP,
  RD_LOCAL_STAGE,
  RD_LOCAL_TOPBAR,
  RD_MASK_OVERLAY,
  RD_MASK_OVERLAY_HAND,
  RD_MASK_STAGE,
  RD_MASK_TRANSFORM,
  RD_PROMPT,
  RD_PROMPT_DOT_PENDING,
  RD_PROMPT_LABEL,
  RD_PROMPT_TOOLS,
  RD_REMOVE_ANNOTATION,
  RD_RESULT_CANVAS_WRAP,
  RD_RESULT_DOWNLOAD,
  RD_RESULT_IMAGE,
  RD_RESULT_PREVIEW,
  RD_RESULT_STAGE,
  RD_SHORTCUT_HINT,
  RD_STAGE_ACTIONS,
  RD_STAGE_MAIN,
  RD_STAGE_TOPBAR,
  RD_TOOL_ACTIVE,
  RD_TOOL_BRUSH,
  RD_TOOL_BTN,
  RD_TOOL_DIVIDER,
  RD_ZOOM_BTN,
  RD_ZOOM_VALUE,
} from '../../components/redrawClasses';
/** 遮罩标记层皮肤（画布系工具页共享） */
export {
  BRUSH_CURSOR,
  MASK_BRUSH_STROKE,
  MASK_LAYER,
  MASK_MARK_BASE,
  MASK_MARK_BRUSH,
  MASK_MARK_ELLIPSE,
  MASK_MARK_ERASER,
  MASK_MARK_INDEX,
  MASK_MARK_INDEX_BRUSH,
  MASK_MARK_SELECTED,
  resizeHandleClass,
} from '../../components/canvasMaskClasses';
/** 上传与预览弹窗 */
export { AssetLibraryModal } from '../../components/AssetLibraryModal';
export { ImageLightbox } from '../../components/ImageLightbox';
export { MobileUploadModal } from '../../components/MobileUploadModal';
/** 左栏上传、设置与提交 */
export { ModelPicker } from '../../components/ModelPicker';
export { ToolSettingsPopover } from '../../components/ToolSettingsPopover';
export { ToolSubmitBar } from '../../components/ToolSubmitBar';
export { ToolUploadCard } from '../../components/ToolUploadCard';
/** 表单卡片 */
export { ToolCard } from '../../components/ToolWidgets';
/** 历史产出网格与历史栏骨架 */
export { ToolHistoryGrid } from '../../components/ToolHistoryPane';
export {
  HP_FLOAT_TOGGLE_ALWAYS,
  HP_FLOAT_TOGGLE_EXPANDED_HIDDEN,
  HP_HEAD_COLLAPSED,
  HP_HISTORY_COLLAPSE,
  HP_HISTORY_HEAD,
  HP_HISTORY_HEAD_H2,
  HP_HISTORY_PANE,
  HP_HISTORY_SCROLL,
  HP_PANE_COLLAPSED,
} from '../../components/historyPaneClasses';
/** 窄屏历史抽屉 */
export {
  ImageUploadArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  cn,
} from '../../ui';
/** 画布系工具页共享上传区皮肤 */
export { CANVAS_TOOL_DROPZONE_WITH_CARD } from '../../components/canvasToolPageClasses';
/** 画布系工具页共享「未上传」空态（演示视频 + 标题 + 说明） */
export { CanvasToolIntro } from '../../components/CanvasToolIntro';
