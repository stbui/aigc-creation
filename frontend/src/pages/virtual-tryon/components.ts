/**
 * 万物上身页面的共享控件入口 —— 目录内文件的唯一外部组件来源。
 *
 * 约定: `virtual-tryon/` 下的文件不从 `src/components` / `src/ui` 直接取件，
 * 一律经由本文件；本页用到的共享控件集中可见，替换或加埋点只改一处。
 *
 * 第三方库（lucide-react）不经本文件 —— 它们不是本项目的共享控件。
 */

/** 工具页左右分栏骨架 */
export { SplitPanel } from '../../components/SplitPanel';

/** 图片上传区：商品图与模特参考图共用，靠 props 区分角色与上限 */
export { ToolImageDropzone } from '../../components/ToolImageDropzone';

/** 提交区与模型选择器 */
export { ToolSubmitBar } from '../../components/ToolSubmitBar';
export { ModelPicker } from '../../components/ModelPicker';

/** 素材库 / 手机上传弹窗 */
export { AssetLibraryModal } from '../../components/AssetLibraryModal';
export { MobileUploadModal } from '../../components/MobileUploadModal';

/** 表单原语 */
export {
  Button,
  CharacterCountTextarea,
  NumberStepper,
  SectionCard,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  cn,
} from '../../ui';
export type { SelectOption } from '../../ui';

