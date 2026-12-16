import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = '专属模特套拍';

export const PAGE_HELP =
  '上传最多 5 款服装，配置专属模特、体型与机位手势，一次生成完整的商拍套图。';

export const MAX_OUTFITS = 5;

export const MODEL_OPTIONS: StudioOption[] = [
  { value: 'library', label: '模特库' },
  { value: 'mine', label: '我的模特' },
  { value: 'upload', label: '上传模特图' },
  { value: 'design', label: '设计专属' },
];

export const SIZE_OPTIONS: StudioOption[] = [
  { value: 's-m', label: 'S-M' },
  { value: 'l', label: 'L' },
  { value: 'xl', label: 'XL' },
  { value: '2xl', label: '2XL' },
  { value: '3xl', label: '3XL' },
  { value: '4xl', label: '4XL' },
  { value: '5xl', label: '5XL' },
  { value: '6xl', label: '6XL' },
];

export const CAMERA_OPTIONS: StudioOption[] = [
  { value: 'front', label: '正面' },
  { value: 'side-front', label: '45° 侧前' },
  { value: 'side', label: '正侧面' },
  { value: 'back', label: '背面' },
];

export const GESTURE_OPTIONS: StudioOption[] = [
  { value: 'natural', label: '自然垂手' },
  { value: 'hand-on-hip', label: '单手叉腰' },
  { value: 'look-back', label: '回望' },
  { value: 'hand-in-pocket', label: '单手插兜' },
  { value: 'hold-hem', label: '轻捏衣角' },
  { value: 'touch-hair', label: '轻拨头发' },
  { value: 'fix-collar', label: '整理衣领' },
  { value: 'walking', label: '走动摆臂' },
];

export const COMBINE_OPTIONS: StudioOption[] = [
  { value: 'all', label: '全组合' },
  { value: 'pair', label: '一一配对' },
];

export const SHOT_OPTIONS: StudioOption[] = [
  { value: 'full', label: '全身' },
  { value: 'three-quarter', label: '七分身' },
  { value: 'half', label: '半身' },
];

export const HAIR_OPTIONS: StudioOption[] = [
  { value: 'inherited', label: '同定妆照' },
  { value: 'text', label: '文字描述' },
  { value: 'reference', label: '参考图取' },
];

export const HEADWEAR_OPTIONS: StudioOption[] = [
  { value: 'none', label: '不戴' },
  { value: 'text', label: '文字描述' },
  { value: 'reference', label: '参考图取' },
];

export const JEWELRY_OPTIONS: StudioOption[] = HAIR_OPTIONS;

export const BAG_OPTIONS: StudioOption[] = [
  { value: 'none', label: '不拿包' },
  { value: 'text', label: '文字描述' },
  { value: 'reference', label: '参考图取' },
];

export const SHOES_OPTIONS: StudioOption[] = [
  { value: 'auto', label: 'AI 搭配' },
  { value: 'text', label: '文字描述' },
  { value: 'reference', label: '参考图取' },
];

export const MATCH_OPTIONS: StudioOption[] = SHOES_OPTIONS;

export const BACKGROUND_MODE_OPTIONS: StudioOption[] = [
  { value: 'studio', label: '纯色影棚' },
  { value: 'scene', label: '场景库' },
  { value: 'text', label: '文字描述' },
  { value: 'reference', label: '参考图匹配' },
];

/** 手势冲突降级说明（docs/003 04 规则约束）。 */
export const GESTURE_RULES = [
  '单手插兜：衣服无口袋时改为自然垂手，禁止凭空加口袋',
  '单手叉腰：手不压住腰头',
  '轻捏衣角：不把下摆塞起、不挡住腰头',
  '整理衣领：不遮挡领型',
];

export const OUTFIT_TIPS = [
  '每张图算一款服装，最多上传 5 款。',
  '建议上传能看清整件服装的主图，款式、颜色与面料以主图为准。',
  '支持 JPG / PNG / WebP，单张不超过 10MB。',
];

export const SECTIONS: StudioSection[] = [
  {
    id: 'outfits',
    no: '01',
    label: 'REFERENCE',
    title: '上传服装',
    required: true,
    help: OUTFIT_TIPS.join(' '),
    fields: [
      {
        kind: 'upload',
        name: 'outfits',
        label: '上传服装',
        required: true,
        max: MAX_OUTFITS,
        hint: '支持多款（最多 5 款）；JPG / PNG / WebP，单张 ≤10MB、≤36MP',
      },
    ],
  },
  {
    id: 'model',
    no: '02',
    label: 'CREATE',
    title: '选择专属模特',
    required: true,
    help: '从「我的定制」选，或上传自己的模特图；请确认资产预览与本次模特身份一致。',
    fields: [
      {
        kind: 'pills',
        name: 'model',
        label: '选择专属模特',
        required: true,
        default: '',
        options: MODEL_OPTIONS,
      },
      {
        kind: 'upload',
        name: 'modelImage',
        label: '上传模特图',
        required: true,
        max: 1,
        hint: 'JPG / PNG / WebP，单张 ≤10MB',
      },
      {
        kind: 'text',
        name: 'designNote',
        label: '模特设计要求',
        maxLength: 300,
        rows: 3,
        placeholder: '描述模特外形、气质与身份特征',
      },
    ],
  },
  {
    id: 'body',
    no: '03',
    label: 'CREATE',
    title: '体型数据',
    help: '未填写时按模特档案 / 定妆照的体型出图。',
    fields: [
      { kind: 'pills', name: 'size', label: '码数', options: SIZE_OPTIONS },
      {
        kind: 'numbers',
        name: 'measurements',
        label: '身高 / 体重 / 三围',
        items: [
          { name: 'height', label: '身高', unit: 'cm' },
          { name: 'weight', label: '体重', unit: 'kg' },
          { name: 'bust', label: '胸围', unit: 'cm' },
          { name: 'waist', label: '腰围', unit: 'cm' },
          { name: 'hip', label: '臀围', unit: 'cm' },
        ],
      },
      {
        kind: 'text',
        name: 'bodyNote',
        label: '体型补充',
        maxLength: 80,
        rows: 2,
        placeholder: '例：肩宽略窄、上身偏长',
      },
    ],
  },
  {
    id: 'pose',
    no: '04',
    label: 'CREATE',
    title: '机位与手势',
    required: true,
    help: GESTURE_RULES.join('；'),
    fields: [
      {
        kind: 'multi-pills',
        name: 'camera',
        label: '机位',
        required: true,
        options: CAMERA_OPTIONS,
        defaults: ['front', 'side', 'back'],
      },
      {
        kind: 'multi-pills',
        name: 'gesture',
        label: '手势',
        required: true,
        options: GESTURE_OPTIONS,
        defaults: ['natural'],
      },
      {
        kind: 'pills',
        name: 'combine',
        label: '组合方式',
        options: COMBINE_OPTIONS,
        default: 'pair',
      },
      { kind: 'pills', name: 'shot', label: '景别', options: SHOT_OPTIONS },
      {
        kind: 'upload',
        name: 'poseReference',
        label: '参考动作（选填）',
        max: 1,
        hint: '上传图片对准复杂姿势，也可只填写动作描述',
      },
      {
        kind: 'text',
        name: 'poseText',
        label: '动作描述（选填）',
        maxLength: 200,
        rows: 3,
        placeholder: '描述希望模特呈现的动作，上传参考图后也可补充说明',
      },
    ],
  },
  {
    id: 'styling',
    no: '05',
    label: 'CREATE',
    title: '造型元素',
    fields: [
      { kind: 'pills', name: 'hair', label: '发型', options: HAIR_OPTIONS },
      { kind: 'pills', name: 'headwear', label: '头饰 / 帽子', options: HEADWEAR_OPTIONS },
      { kind: 'pills', name: 'jewelry', label: '首饰', options: JEWELRY_OPTIONS },
      { kind: 'pills', name: 'bag', label: '包', options: BAG_OPTIONS },
      { kind: 'pills', name: 'shoes', label: '鞋子', options: SHOES_OPTIONS },
      { kind: 'pills', name: 'match', label: '搭配服装', options: MATCH_OPTIONS },
    ],
  },
  {
    id: 'background',
    no: '06',
    label: 'CREATE',
    title: '背景',
    required: true,
    fields: [
      {
        kind: 'pills',
        name: 'backgroundMode',
        label: '背景方式',
        required: true,
        options: BACKGROUND_MODE_OPTIONS,
      },
      {
        kind: 'swatch',
        name: 'backgroundSwatch',
        label: '背景色',
        default: 'light-gray',
        options: [
          { value: 'white', label: '纯白', hex: '#FFFFFF' },
          { value: 'light-gray', label: '浅灰', hex: '#E6E6E6' },
          { value: 'warm-beige', label: '暖米', hex: '#EFE6D9' },
          { value: 'cream', label: '奶油', hex: '#F7F1E3' },
          { value: 'light-pink', label: '浅粉', hex: '#F6E4E6' },
          { value: 'mist-blue', label: '雾蓝', hex: '#DFE6EC' },
          { value: 'oat', label: '燕麦', hex: '#E3DACB' },
          { value: 'dark-gray', label: '深灰', hex: '#5A5A5A' },
        ],
      },
    ],
  },
  {
    id: 'brief',
    no: '07',
    label: 'BRIEF',
    title: '补充要求',
    fields: [
      {
        kind: 'text',
        name: 'brief',
        label: '补充要求（对每一张生效）',
        maxLength: 500,
        rows: 3,
        placeholder: '例：面料特写那张不要出现人脸；腰头细节保持原样',
      },
    ],
  },
];

export function labelOf(options: StudioOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}
