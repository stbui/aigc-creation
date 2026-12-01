/**
 * 图生视频页面的共享组件入口。
 *
 * 业务组件（VideoSettingsCard / VideoResultPane / VideoUploadPreview）留在本目录，
 * 这里只集中转出跨页面复用的控件与类型。
 */
export { ToolShell, type ToolAsset, type ToolResult, type UploadPreviewControls } from '../../components/ToolShell';
export { ToolCard, PillOptions } from '../../components/ToolWidgets';
export { ModelPicker, type ModelPickerProps } from '../../components/ModelPicker';
export { ResultMedia, formatDuration } from '../../components/ResultMedia';
export { ToolEmptyState, ToolGeneratingState } from '../../components/ToolEmptyState';
export type { PublicModelGroup } from '../../lib/models';

/* shadcn 组合件：状态提示 / 骨架 / 下载动作统一从 C 端取用层来。 */
export {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Skeleton,
} from '../../ui';
