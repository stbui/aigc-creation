/**
 * 万物上身页面的常量与表单模型 —— 目录内唯一常量入口。
 *
 * 后端尚未注册 `virtual_tryon` 能力（2026-12-15）。本文件里的能力 id、
 * 比例 / 张数 / 分辨率选项都按 `docs/002.md` 的界面语义落前端默认值；
 * 待 S1 冻结契约、后端注册能力后，应以能力参数表为准回填，不在页面里
 * 另造一份后端字段。
 */

/** 能力 id；与后端注册表对齐前，页面只做参数配置，不提交任务 */
export const CAPABILITY = 'virtual_tryon';

export const PAGE_TITLE = '万物上身';

/** 商品图最多 6 张（docs/002.md §01） */
export const PRODUCT_MAX = 6;

/** 参考模特最多 1 张（docs/002.md §04） */
export const REFERENCE_MAX = 1;

/** 商品卖点 & 要求最大长度（页面级前置约束，后端契约未冻结） */
export const BRIEF_MAX = 2000;

/** 模特 / 场景额外描述最大长度 */
export const MODEL_DESC_MAX = 500;

/**
 * 生成张数区间。
 *
 * docs/002.md 只要求「生成张数」字段，没有给区间；这里先用 1–4 的保守区间，
 * TODO(002): 后端能力注册时以参数表为准，若区间不同只改这里。
 */
export const MIN_COUNT = 1;
export const MAX_COUNT = 4;
export const DEFAULT_COUNT = 1;

export const DEFAULT_RATIO = '3:4';
export const DEFAULT_RESOLUTION = '1k';

/**
 * 画面比例候选。
 *
 * TODO(002): 与后端能力参数表对齐后再决定是否保留 / 扩展；当前按商拍常用比例。
 */
export const RATIO_OPTIONS = [
  { value: '1:1', label: '1:1' },
  { value: '3:4', label: '3:4' },
  { value: '4:5', label: '4:5' },
  { value: '9:16', label: '9:16' },
] as const;

/** 画质档位；与全站生图能力一致 */
export const RESOLUTION_OPTIONS = [
  { value: '1k', label: '1K (1024px)' },
  { value: '2k', label: '2K (2048px)' },
  { value: '4k', label: '4K (4096px)' },
] as const;

export type ModelMode = 'smart' | 'reference';
export type StylePreset = 'campaign' | 'balanced' | 'tryon';

export interface ChoiceOption {
  value: string;
  label: string;
}

export const MODEL_MODES: ReadonlyArray<{
  value: ModelMode;
  label: string;
  description: string;
}> = [
  {
    value: 'smart',
    label: '智能模特',
    description: '深度解析商品，自动生成匹配的模特和场景',
  },
  {
    value: 'reference',
    label: '参考模特图',
    description: '上传 1 张模特参考图，沿用其身份与气质',
  },
];

export const STYLE_PRESETS: ReadonlyArray<{
  value: StylePreset;
  label: string;
  description: string;
}> = [
  {
    value: 'campaign',
    label: '宣传大片',
    description: '强氛围、强造型，适合主视觉与投放素材。',
  },
  {
    value: 'balanced',
    label: '平衡',
    description: '商品与氛围兼顾，适合日常商拍。',
  },
  {
    value: 'tryon',
    label: '真实试穿',
    description: '弱化造型，优先真实上身效果。',
  },
];

export interface PhotoControl {
  key: PhotoKey;
  label: string;
  options: ReadonlyArray<ChoiceOption>;
}

export type PhotoKey = 'angle' | 'shot' | 'lighting' | 'lens' | 'depth' | 'background';

const INHERIT_OPTIONS: ReadonlyArray<ChoiceOption> = [
  { value: 'main', label: '沿用主图' },
  { value: 'reference', label: '跟参考图' },
];

/** docs/002.md §03 的六组专业摄影控制 */
export const PHOTO_CONTROLS: ReadonlyArray<PhotoControl> = [
  {
    key: 'angle',
    label: '机位角度',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'eye', label: '平视' },
      { value: 'high', label: '略俯拍' },
      { value: 'top', label: '正俯拍' },
      { value: 'low', label: '仰拍' },
      { value: 'low-detail', label: '低角度特写' },
      { value: 'side', label: '侧拍' },
      { value: 'three-quarter', label: '四分之三侧' },
      { value: 'over-shoulder', label: '过肩视觉' },
      { value: 'back', label: '背面' },
    ],
  },
  {
    key: 'shot',
    label: '景别',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'long', label: '远景' },
      { value: 'full', label: '全身' },
      { value: 'seven', label: '七分身' },
      { value: 'half', label: '半身' },
      { value: 'close', label: '特写' },
    ],
  },
  {
    key: 'lighting',
    label: '布光',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'soft', label: '柔光顺光' },
      { value: 'backlight', label: '逆光' },
      { value: 'side-back', label: '侧逆光' },
      { value: 'side', label: '侧光' },
      { value: 'window', label: '自然窗光' },
      { value: 'dusk', label: '黄昏暖光' },
      { value: 'studio', label: '棚拍均匀光' },
      { value: 'hard', label: '硬光高对比' },
    ],
  },
  {
    key: 'lens',
    label: '镜头',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'standard', label: '标准机位' },
      { value: 'tele', label: '长焦压缩' },
      { value: 'wide', label: '广角透视' },
      { value: 'macro', label: '微距镜头' },
    ],
  },
  {
    key: 'depth',
    label: '景深',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'deep', label: '全景清晰' },
      { value: 'natural', label: '自然景深' },
      { value: 'shallow', label: '浅景深虚化' },
    ],
  },
  {
    key: 'background',
    label: '背景',
    options: [
      ...INHERIT_OPTIONS,
      { value: 'original', label: '保持原背景' },
      { value: 'solid', label: '纯色影棚' },
      { value: 'indoor', label: '真实室内' },
      { value: 'street', label: '城市街景' },
      { value: 'outdoor', label: '自然户外' },
      { value: 'blur', label: '背景柔焦' },
    ],
  },
];

export interface VirtualTryonForm extends Record<PhotoKey, string> {
  brief: string;
  mode: ModelMode;
  modelDescription: string;
  keepConsistency: boolean;
  style: StylePreset;
  ratio: string;
  count: number;
  resolution: string;
}

export const DEFAULT_FORM: VirtualTryonForm = {
  brief: '',
  mode: 'smart',
  modelDescription: '',
  keepConsistency: true,
  style: 'balanced',
  ratio: DEFAULT_RATIO,
  count: DEFAULT_COUNT,
  resolution: DEFAULT_RESOLUTION,
  angle: 'main',
  shot: 'main',
  lighting: 'main',
  lens: 'main',
  depth: 'main',
  background: 'main',
};

/** 模特 / 场景描述的示例，只描述人和场景，不写商品面料与款式 */
export const MODEL_DESC_PLACEHOLDER =
  '例如：\n模特：年轻女性，中国面孔，长发，自然站姿\n场景：城市街头，晴天\n风格：休闲通勤，简约时尚\n色调：美拉德色系';

