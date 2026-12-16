/** 万物上身页面的常量与表单模型 —— 目录内唯一常量入口。 */

export const PAGE_TITLE = '万物上身';

/** 商品图最多 6 张（docs/002.md §01） */
export const PRODUCT_MAX = 6;

/** 参考模特最多 1 张（docs/002.md §04） */
export const REFERENCE_MAX = 1;

/** 商品卖点 & 要求最大长度（页面级前置约束，后端契约未冻结） */
export const BRIEF_MAX = 2000;

/** 额外描述最大长度 */
export const MODEL_DESC_MAX = 500;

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

export const BRIEF_VOCABULARY = [
  { label: '产品名称', value: '产品名称：' },
  { label: '核心卖点', value: '核心卖点：' },
  { label: '适用人群', value: '适用人群：' },
  { label: '期望场景', value: '期望场景：' },
  { label: '具体参数', value: '具体参数：' },
  { label: '款式细节', value: '款式细节：' },
  { label: '下装细节', value: '下装细节：' },
  { label: '上衣 / 外套 / 马甲', value: '上衣 / 外套 / 马甲' },
  { label: '连衣裙', value: '连衣裙' },
  { label: '有袖 / 无袖', value: '有袖 / 无袖' },
  { label: '仿皮草 / 抓绒', value: '仿皮草 / 抓绒' },
  { label: '蕾丝 / 磨毛', value: '蕾丝 / 磨毛' },
  { label: '拼接 / 抽褶 / 肩带', value: '拼接 / 抽褶 / 肩带' },
  { label: '领型 / 拉链 / 袢带', value: '领型 / 图上可见的拉链 / 袢带' },
  { label: '裤型 / 裙型', value: '裤型 / 裙型' },
  { label: '长度 / 腰头', value: '长度 / 腰头' },
  { label: '满印花色 / 纯色', value: '满印花色 / 纯色' },
  { label: '颜色名', value: '颜色名：' },
] as const;

export const EXTRA_DESCRIPTION_VOCABULARY = [
  { label: '模特身份', value: '模特：年轻女性，中国面孔' },
  { label: '身材', value: '身材：' },
  { label: '姿态', value: '姿态：自然站姿' },
  { label: '场景', value: '场景：城市街头，晴天' },
  { label: '风格', value: '风格：休闲通勤，简约时尚' },
  { label: '色调', value: '色调：美拉德色系' },
] as const;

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
    label: '景别（镜头拉近拉远）',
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
    label: '镜头（焦段 / 机位）',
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
  preserveStructure: boolean;
  style: StylePreset;
}

export const DEFAULT_FORM: VirtualTryonForm = {
  brief: '',
  mode: 'smart',
  modelDescription: '',
  keepConsistency: true,
  preserveStructure: false,
  style: 'balanced',
  angle: 'main',
  shot: 'main',
  lighting: 'main',
  lens: 'main',
  depth: 'main',
  background: 'main',
};

/** 额外描述示例，只描述人和场景，不写商品面料与款式 */
export const MODEL_DESC_PLACEHOLDER =
  '例如：\n模特：年轻女性，中国面孔，长发，自然站姿\n场景：城市街头，晴天\n风格：休闲通勤，简约时尚\n色调：美拉德色系';

