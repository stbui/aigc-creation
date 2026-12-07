import { Circle, Eraser, Hand, Paintbrush, Square } from 'lucide-react';

import type { PaintTool, RegionBounds, ResizeHandle } from '../../mask-sdk';
import type { ToolAsset } from './components';

/**
 * 局部重绘画布页面的常量与类型 —— 目录内文件的唯一常量入口。
 *
 * 矢量标记协议 (画笔/橡皮/框选/圈选)、区域包围盒与画布状态已收进独立
 * SDK（`src/mask-sdk`）；这里只保留页面自己的工具表、区域上限与画布句柄。
 * 目录内新增共享常量时在这里补一行。
 */

export type {
  Mark,
  MaskState,
  PaintTool,
  RegionBounds,
  ResizeHandle,
  ShapeMark,
  ShapeTool,
  StrokeMark,
  StrokeTool,
} from '../../mask-sdk';

export const CAPABILITY = 'local_redraw';

/** SplitPanel 的局部重绘覆盖：仅调整间距、桌面裁切和历史栏轨道。 */
export const WORKSPACE_CLASSES =
  'min-h-0! pr-[var(--space-16)]! max-[901px]:gap-3 min-[901px]:overflow-hidden min-[901px]:max-[1201px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!';

export const HISTORY_COLUMNS =
  'min-[1367px]:grid-cols-[390px_minmax(520px,1fr)_176px]! min-[1201px]:max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)_192px]!';

export const HISTORY_COLUMNS_COLLAPSED =
  'min-[1367px]:grid-cols-[432px_minmax(560px,1fr)_192px]! min-[1201px]:max-[1367px]:grid-cols-[216px_minmax(0,1fr)_192px]!';

/** 页面只有 3 条描述位，遮罩也必须与之一致，不能多圈区域却没有描述。 */
export const MAX_ANNOTATIONS = 3;

/** 画布缩放区间与步进 (%)，键盘与按钮共用 */
export const ZOOM_MIN = 70;
export const ZOOM_MAX = 140;
export const ZOOM_STEP = 10;

/** 画布底部快捷键提示；与 `hooks.ts` 的键盘监听保持同一份文案。 */
export const SHORTCUT_HINT =
  '快捷键：H 抓手 · B 涂抹 · E 擦除 · Ctrl+Z 撤回 · Ctrl+Shift+Z 恢复 · +/- 缩放';

/**
 * 一个标注区域的编辑草稿：描述 + 可选参考图。
 *
 * 按区域 id 索引保存，删除 / 重排其它区域不会串位。
 */
export interface AnnotationDraft {
  prompt: string;
  reference: ToolAsset | null;
}

export const TOOLS: { value: PaintTool; label: string; shortcut: string; icon: typeof Hand }[] = [
  { value: 'hand', label: '抓手', shortcut: 'H', icon: Hand },
  { value: 'eraser', label: '擦除', shortcut: 'E', icon: Eraser },
  { value: 'rect', label: '框选', shortcut: 'R', icon: Square },
  { value: 'ellipse', label: '圈选', shortcut: 'O', icon: Circle },
  { value: 'brush', label: '涂抹', shortcut: 'B', icon: Paintbrush },
];

export const RESIZE_HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/**
 * 单条标注卡：标题行 + 描述，右侧 64px 参考图上传位。
 *
 * 基础皮肤来自 `redrawClasses.RD_PROMPT`；这里按线上实拍改成两行两列网格。
 */
export const ANNOTATION_CARD =
  'relative mt-0! p-4 rounded-[var(--radius-control)] bg-[var(--tool-surface-12)] grid! grid-cols-[minmax(0,1fr)_64px] grid-rows-[20px_minmax(44px,auto)] gap-x-2! gap-y-0';

export const ANNOTATION_LABEL =
  '[grid-area:1/1] flex min-h-5 items-center gap-2 text-sm leading-5 text-[color:var(--wb-text)]';

/**
 * 标注描述输入框：使用独立的输入面板皮肤，让用户能明确识别可编辑区域。
 * 不能只依赖 placeholder —— 输入后 placeholder 会消失，边界与聚焦态仍需保留。
 */
export const ANNOTATION_TEXTAREA =
  '[grid-area:2/1] w-full min-h-[56px] resize-none overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-2 font-[inherit] text-sm leading-[22px] text-[color:var(--wb-text)] outline-none transition-[border-color,box-shadow] duration-[0.16s] placeholder:text-[color:var(--text-body)] focus:border-[var(--brand-light)] focus:shadow-[0_0_0_2px_var(--brand-bg)] disabled:cursor-not-allowed disabled:opacity-70';

/** 参考图上传位：空态虚线框，有图时实线并铺满缩略图 */
export const ANNOTATION_REFERENCE =
  '[grid-area:1/2/3/3] flex! size-16 flex-col! items-center! justify-center gap-[3px]! self-center m-0! cursor-pointer overflow-hidden rounded-[var(--radius-control)] border border-dashed border-border bg-[var(--surface)] p-0 text-xs leading-4 text-[color:var(--text-body)]';

export const ANNOTATION_REFERENCE_FILLED = 'relative border-solid';

export const ANNOTATION_REFERENCE_REMOVE =
  'absolute top-0.5 right-0.5 z-2 grid size-4 cursor-pointer place-items-center rounded-full border-0 bg-[var(--media-control-remove-bg)] p-0 text-card';

/** 画布对外的动作 */
export interface MaskPainterHandle {
  toBlob: () => Promise<Blob | null>;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  getRegionCount: () => number;
  getRegionBounds: () => RegionBounds[];
  /** 按稳定标记 id 删除区域；不能按下标，完全擦除的隐藏区域会导致错删。 */
  removeRegion: (id: number) => void;
}
