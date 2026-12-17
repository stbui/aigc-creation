import type { ShapePreset } from './types';

export type DesignToolId =
  | 'templates'
  | 'add'
  | 'elements'
  | 'text'
  | 'photos'
  | 'background'
  | 'magic'
  | 'mine'
  | 'ai_text';

export const RAIL_ITEMS: Array<{ id: Exclude<DesignToolId, 'ai_text'>; label: string }> = [
  { id: 'add', label: '添加' },
  { id: 'templates', label: '模板' },
  { id: 'elements', label: '素材' },
  { id: 'text', label: '文字' },
  { id: 'photos', label: '图片' },
  { id: 'background', label: '背景' },
  { id: 'magic', label: 'AI妙笔' },
  { id: 'mine', label: '我的' },
];

export const TEMPLATE_CATEGORIES = [
  '全部',
  '小红书封面',
  '电商主图',
  '活动促销',
  '喜报战报',
  '招聘招募',
  '公众号首图',
  '横版Banner',
  '餐饮美食',
  '教育培训',
  '企业宣传',
  '传统节日',
  '二十四节气',
  '放假通知',
  '热点小节',
  '公益热点',
] as const;

export const RATIO_FILTERS: Array<{
  id: string;
  label: string;
  match: (width: number, height: number) => boolean;
}> = [
  { id: 'all', label: '全部尺寸', match: () => true },
  { id: '9:16', label: '9:16 手机海报', match: (w, h) => w < h && h / w >= 1.5 },
  { id: '3:4', label: '3:4 小红书封面', match: (w, h) => w < h && h / w < 1.5 },
  { id: '1:1', label: '1:1 电商主图', match: (w, h) => Math.abs(w - h) <= 4 },
  { id: 'wechat', label: '900×383 公众号首图', match: (w, h) => w > h && w / h >= 2 },
  { id: '16:9', label: '16:9 横版Banner', match: (w, h) => w > h && w / h < 2 },
];

export const SHAPE_PRESETS: ShapePreset[] = [
  {
    id: 'rect',
    label: '圆角矩形',
    shapeKind: 'rect',
    fill: '#18181b',
    borderRadius: 24,
    width: 420,
    height: 180,
  },
  {
    id: 'pill',
    label: '胶囊标签',
    shapeKind: 'rect',
    fill: '#b91c1c',
    borderRadius: 999,
    width: 460,
    height: 112,
  },
  {
    id: 'circle',
    label: '正圆形',
    shapeKind: 'circle',
    fill: '#f59e0b',
    borderRadius: 0,
    width: 280,
    height: 280,
  },
  {
    id: 'outline',
    label: '极简线框',
    shapeKind: 'rect',
    fill: 'transparent',
    stroke: '#18181b',
    strokeWidth: 4,
    borderRadius: 16,
    width: 640,
    height: 420,
  },
];

export const ACTION_LIST = [
  'crop',
  'ai_cutout',
  'tone',
  'filter',
  'ai_edit',
  'ai_erase',
  'ai_upscale',
  'ai_expand',
  'ai_text',
  'ai_layering',
  'vectorize',
  'more',
] as const;

export type ActionId = (typeof ACTION_LIST)[number];

export const ASPECT_RATIOS = ['9:16', '3:4', '1:1', '4:3', '16:9'] as const;

export const TRANSLATE_LANGS: Array<{ value: string; label: string }> = [
  { value: 'en', label: '翻译为英文' },
  { value: 'ja', label: '翻译为日文' },
  { value: 'ko', label: '翻译为韩文' },
  { value: 'zh-CN', label: '翻译为中文' },
];

export const ZOOM_LEVELS = [0.25, 0.34, 0.5, 0.75, 1, 1.5];

export const CROP_RATIOS: Array<{ id: string; label: string; ratio: number | null }> = [
  { id: 'free', label: '自由', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
];

export const HANDLE_CURSORS: Record<string, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
};

export const LAYER_TYPE_LABELS: Record<string, string> = {
  text: '文字图层',
  image: '图片图层',
  shape: '形状图层',
};

export const EXPORT_OPTIONS: Array<{ id: string; label: string; hint: string }> = [
  { id: 'png', label: '高清 PNG 图片', hint: '无损推荐' },
  { id: 'jpg', label: '高清 JPG 图片', hint: '体积更小' },
  { id: 'transparent', label: '透明 PNG (仅保留图层)', hint: '无背景层' },
  { id: 'package', label: '分层素材包 ZIP', hint: 'AI 图文分层' },
  { id: 'psd', label: 'PSD 分层工程 (Beta)', hint: 'AI 图文分层' },
];

export const QUICK_HELP_ITEMS: Array<[string, string]> = [
  ['撤销', '⌘Z'],
  ['重做', '⌘⇧Z'],
  ['复制选中层', '⌘D'],
  ['删除选中层', 'Delete / Backspace'],
  ['移动选中层', '↑ ↓ ← → (1px)'],
  ['按住 Shift 移动', '10px'],
  ['缩放画布', '⌘ + 滚轮'],
];
