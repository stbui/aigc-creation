/**
 * 去除水印页面的复用组件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `watermark-remove/` 下的文件不从 `src/components` 直接取东西,
 * 一律经由本文件 —— 页面用到的共享控件集中可见, 替换或加埋点只改一处。
 * 目录内新增共享组件引用时在这里补一行 re-export。
 *
 * 第三方库 (lucide-react) 不经本文件 —— 它们不是本项目的共享控件。
 */

export type { ToolAsset, ToolResult } from '../../components/toolShellTypes';
/** 工具页左右分栏骨架 */
export { SplitPanel, type SplitPanelProps } from '../../components/SplitPanel';
/** 表单卡片 */
export { ToolCard } from '../../components/ToolWidgets';
/** 上传卡：标题行 + 素材库 / 手机上传入口 + 已上传预览 */
export { ToolUploadCard } from '../../components/ToolUploadCard';
/** 左栏底部提交区（高级设置 + 模型选择 + 主按钮） */
export { ToolSubmitBar } from '../../components/ToolSubmitBar';
/** 高级设置浮层（比例 / 画质 + 模型选择） */
export { ToolSettingsPopover } from '../../components/ToolSettingsPopover';
/** 模型选择与实时报价 */
export { ModelPicker } from '../../components/ModelPicker';
export type { PublicModelGroup } from '../../lib/models';
/** 左栏输入侧的类型契约 */
export {
  ToolTrailingContext,
  type SettingsSpec,
  type ToolTrailingControl,
  type UploadPreviewControls,
  type UploadSpec,
} from '../../components/toolShellTypes';
/** 水印遮罩画布: 抓手 / 框选 / 撤回恢复 / 导出透明 PNG */
export {
  WatermarkMaskEditor,
  type WatermarkMaskHandle,
  type WatermarkMaskRegion,
  type WatermarkMaskTool,
} from '../../components/WatermarkMaskEditor';
/** 历史产出面板 */
export { ToolHistoryPane } from '../../components/ToolHistoryPane';
export { ToolHistoryGrid } from '../../components/ToolHistoryPane';
export { HP_HISTORY_PANE } from '../../components/historyPaneClasses';
export { Tabs, TabsContent, TabsList, TabsTrigger, cn } from '../../ui';
export { ToolResultPane } from '../../components/ToolResultPane';
/** 画布系工具页共享上传区皮肤 */
export { CANVAS_TOOL_DROPZONE } from '../../components/canvasToolPageClasses';
/** 画布系工具页共享「未上传」空态（演示视频 + 标题 + 说明） */
export { CanvasToolIntro } from '../../components/CanvasToolIntro';
