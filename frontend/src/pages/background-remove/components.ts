/**
 * 一键抠图页面的复用组件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `background-remove/` 下的文件不从 `src/components` 直接取东西,
 * 一律经由本文件 —— 页面用到的共享控件集中可见, 替换或加埋点只改一处。
 * 目录内新增共享组件引用时在这里补一行 re-export。
 *
 * 第三方库 (lucide-react) 不经本文件 —— 它们不是本项目的共享控件。
 * 本页自己的原图预览组件以 `SourcePreview.tsx` 具名文件存在, 同样不经本文件。
 */

/** 工具页左右分栏骨架 (与去水印页同源) */
export { SplitPanel, type SplitPanelProps } from '../../components/SplitPanel';
/** 上传卡 / 提交区 / 高级设置 / 模型选择 */
export { ToolUploadCard } from '../../components/ToolUploadCard';
export { ToolSubmitBar } from '../../components/ToolSubmitBar';
export { ToolSettingsPopover } from '../../components/ToolSettingsPopover';
export { ModelPicker } from '../../components/ModelPicker';
/** 素材库 / 手机上传 / 灯箱 / 结果三态 */
export { AssetLibraryModal } from '../../components/AssetLibraryModal';
export { MobileUploadModal } from '../../components/MobileUploadModal';
export { ImageLightbox } from '../../components/ImageLightbox';
export { ToolResultPane } from '../../components/ToolResultPane';
export { ToolHistoryGrid } from '../../components/ToolHistoryPane';
export type { ToolHistoryTask } from '../../hooks/useToolHistory';
/** 工具页素材与结果契约 */
export type { ToolAsset, ToolResult, UploadSpec } from '../../components/toolShellTypes';
/** 表单卡片 */
export { ToolCard } from '../../components/ToolWidgets';
/** 背景色工作台: 色板 + 自定义 HEX + 不透明度 */
export { ColorStudio } from '../../components/ColorStudio';
/** 抠图结果编辑器: 换底色 / 对比原图 / 下载 */
export { MattingResultEditor } from '../../components/MattingResultEditor';
/** 透明棋盘格皮肤（结果编辑舞台与原图预览同源） */
export { MATTING_CHECKERBOARD } from '../../components/mattingClasses';
/** 画布系工具页共享上传区皮肤（透明铺满，棋盘格透出） */
export { CANVAS_TOOL_DROPZONE_WITH_PLAIN } from '../../components/canvasToolPageClasses';
/** shadcn 组合件：上传位与空态统一从 C 端取用层来 */
export { Button, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../../ui';
export {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
} from '../../ui';
export { HP_HISTORY_PANE } from '../../components/historyPaneClasses';
