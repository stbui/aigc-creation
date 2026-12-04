/**
 * 去除水印页面的复用组件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `watermark-remove/` 下的文件不从 `src/components` 直接取东西,
 * 一律经由本文件 —— 页面用到的共享控件集中可见, 替换或加埋点只改一处。
 * 目录内新增共享组件引用时在这里补一行 re-export。
 *
 * 第三方库 (lucide-react) 不经本文件 —— 它们不是本项目的共享控件。
 */

/** 工具页外壳 (左表单 / 右结果 / 尾部历史) */
export { ToolShell, type ToolAsset } from '../../components/ToolShell';
/** 表单卡片 */
export { ToolCard } from '../../components/ToolWidgets';
/** 水印遮罩画布: 抓手 / 框选 / 撤回恢复 / 导出透明 PNG */
export {
  WatermarkMaskEditor,
  type WatermarkMaskHandle,
  type WatermarkMaskRegion,
  type WatermarkMaskTool,
} from '../../components/WatermarkMaskEditor';
/** 历史产出面板 */
export { ToolHistoryPane } from '../../components/ToolHistoryPane';
/** 画布系工具页共享页面根栅格与上传区皮肤（局部重绘 / 去水印 / 抠图同源） */
export {
  CANVAS_PAGE_BASE,
  CANVAS_PAGE_COLUMNS,
  CANVAS_PAGE_MOBILE,
  CANVAS_TOOL_DROPZONE,
} from '../../components/canvasToolPageClasses';
/** 画布系工具页共享「未上传」空态（演示视频 + 标题 + 说明） */
export { CanvasToolIntro } from '../../components/CanvasToolIntro';
