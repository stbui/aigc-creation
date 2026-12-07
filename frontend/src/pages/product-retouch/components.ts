/**
 * 产品精修页面的复用组件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `product-retouch/` 下的文件不从 `src/components` 直接取东西,
 * 一律经由本文件 —— 页面用到的共享控件集中可见, 替换或加埋点只改一处。
 * 目录内新增共享组件引用时在这里补一行 re-export。
 *
 * 第三方库 (lucide-react) 不经本文件 —— 它们不是本项目的共享控件。
 */

/** 工具页骨架、表单与结果 */
export { SplitPanel } from '../../components/SplitPanel';
export { ToolUploadCard } from '../../components/ToolUploadCard';
export { ToolSubmitBar } from '../../components/ToolSubmitBar';
export { ToolSettingsPopover } from '../../components/ToolSettingsPopover';
export { ModelPicker } from '../../components/ModelPicker';
export { ToolResultPane } from '../../components/ToolResultPane';
export { AssetLibraryModal } from '../../components/AssetLibraryModal';
export { MobileUploadModal } from '../../components/MobileUploadModal';
export { ImageLightbox } from '../../components/ImageLightbox';
export { ToolTrailingContext } from '../../components/toolShellTypes';
export type { ToolAsset, ToolResult, UploadSpec } from '../../components/toolShellTypes';
/** 单选 pill 与表单卡片 */
export { PillOptions, ToolCard } from '../../components/ToolWidgets';
/** 历史产出面板 */
export { ToolHistoryPane } from '../../components/ToolHistoryPane';
export { ToolHistoryGrid } from '../../components/ToolHistoryPane';
export { HP_HISTORY_PANE } from '../../components/historyPaneClasses';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui';
export type { ToolTrailingControl } from '../../components/toolShellTypes';
/** 商品图上传预览与原图展示 (与换色 / 详情图共用) */
export {
  ProductSourceResult,
  ProductSourceUploadPreview,
  productSourcePane,
  productSourceUploadPreview,
} from '../../components/ProductSourcePreview';
/** 产品系五页共用的页面根类与上传区皮肤（翻译 / 精修 / 换色 / 旋转 / 扩图） */
export { PRODUCT_TOOL_DROPZONE, PRODUCT_TOOL_PAGE } from '../../components/productToolPageClasses';
