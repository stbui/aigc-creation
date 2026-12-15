import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = 'AI 智能搭配';

export const PAGE_HELP =
  '只需一件主单品，AI 先补齐搭配再按摄影参数出片；一次可出多套方案，第 1 张为推荐套。';

export const MAX_IMAGES = 6;

export const OCCASION_OPTIONS: StudioOption[] = [
  { value: 'street', label: '街拍' },
  { value: 'commute', label: '通勤' },
  { value: 'casual', label: '休闲' },
  { value: 'date', label: '约会' },
  { value: 'vacation', label: '度假' },
  { value: 'party', label: '晚宴派对' },
];

export const FILL_OPTIONS: StudioOption[] = [
  { value: 'top', label: '上衣' },
  { value: 'pants', label: '裤子' },
  { value: 'skirt', label: '裙子' },
  { value: 'shoes', label: '鞋子' },
  { value: 'bag', label: '包包' },
  { value: 'hat', label: '帽子' },
  { value: 'accessory', label: '配饰' },
];

export const STYLE_OPTIONS: StudioOption[] = [
  { value: 'campaign', label: '宣传大片' },
  { value: 'balanced', label: '平衡' },
  { value: 'try-on', label: '真实试穿' },
];

export const SECTIONS: StudioSection[] = [
  {
    id: 'upload',
    no: '01',
    label: 'REFERENCE',
    title: '上传素材',
    fields: [
      {
        kind: 'upload',
        name: 'product',
        label: '上传单品图',
        required: true,
        max: MAX_IMAGES,
        hint: 'JPG / PNG / WebP，单张 ≤10MB',
      },
      {
        kind: 'upload',
        name: 'reference',
        label: '上传参考图（非必填）',
        max: MAX_IMAGES,
        hint: '说明风格、排版、背景或品牌',
      },
      {
        kind: 'upload',
        name: 'model',
        label: '上传模特图（非必填）',
        max: MAX_IMAGES,
        hint: '保留完整人物、脸部与姿势',
      },
    ],
  },
  {
    id: 'occasion',
    no: '02',
    label: 'CREATE',
    title: '场合气质',
    help: '决定整套 LOOK 的风格方向，可随时改。',
    fields: [{ kind: 'pills', name: 'occasion', label: '场合', options: OCCASION_OPTIONS }],
  },
  {
    id: 'fill',
    no: '03',
    label: 'CREATE',
    title: '需要 AI 补齐',
    help: '已上传的货原款保留，不会改版；上传模特图后默认保留模特原鞋与真实头身比。',
    fields: [
      {
        kind: 'multi-pills',
        name: 'fill',
        label: '补齐单品',
        options: FILL_OPTIONS,
        defaults: ['hat'],
      },
    ],
  },
  {
    id: 'brief',
    no: '04',
    label: 'BRIEF',
    title: '搭配要求',
    fields: [
      {
        kind: 'text',
        name: 'brief',
        label: '搭配要求（非必填）',
        maxLength: 2000,
        rows: 4,
        placeholder: '可写风格偏好（如「美拉德暖色、不要太甜、包要小巧」）；不写则 AI 按单品与场合给出多套方案',
      },
    ],
  },
  {
    id: 'style',
    no: '05',
    label: 'STYLE',
    title: '画面取向',
    help: '建议整组保持一致；具体构图、背景与视觉重点可在创作要求中补充。',
    fields: [
      {
        kind: 'pills',
        name: 'style',
        label: '画面取向',
        options: STYLE_OPTIONS,
        default: 'balanced',
      },
    ],
  },
  {
    id: 'controls',
    no: '06',
    label: 'CREATE',
    title: '专业摄影控制',
    fields: [
      {
        kind: 'photo-controls',
        name: 'controls',
        preserveName: 'preserve',
        label: '专业摄影控制',
      },
    ],
  },
  {
    id: 'format',
    no: '07',
    label: 'FORMAT',
    title: '生成比例',
    required: true,
    fields: [{ kind: 'ratio', name: 'ratio', required: true }],
  },
  {
    id: 'output',
    title: '生成设置',
    fields: [
      {
        kind: 'output',
        name: 'output',
        countName: 'count',
        modelName: 'model-key',
        resolutionName: 'resolution',
        defaultCount: '3',
      },
    ],
  },
];
