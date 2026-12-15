import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = '平铺/人台试衣';

export const PAGE_HELP =
  '上传平铺图或人台服饰图和模特图，一键生成模特上身试穿商拍图。';

export const MAX_IMAGES = 6;

export const GEN_MODE_OPTIONS: StudioOption[] = [
  { value: 'standard', label: '标准模式' },
  { value: 'innerwear', label: '内衣 / 童装 NEW' },
];

export const REFERENCE_MODE_OPTIONS: StudioOption[] = [
  { value: 'top-bottom', label: '换上下装' },
  { value: 'one-piece', label: '换连体' },
];

export const STYLE_OPTIONS: StudioOption[] = [
  { value: 'campaign', label: '宣传大片' },
  { value: 'balanced', label: '平衡' },
  { value: 'try-on', label: '真实试穿' },
];

/** docs/009 02 的 5 条 Tips。 */
export const UPLOAD_TIPS = [
  '每个槽位请传能看见整件的平铺或人台图（认有袖无袖、衣长、下摆）；特写只能当认面料。',
  '成图只穿你上传的那一件：模特图上原来的衣服（含同类相似款）会被整件替换；只传上装时下装保持模特原样。',
  '商品卖点里写清品类、面料家族、有袖无袖，以及图上确实有的拉链 / 袢带；图上没有的附件不要写。',
  '人台塑料躯干不是人体；平铺时的褶皱和衣架肩型只是拍摄状态，上身后按真人重建。',
  '支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP。',
];

export const SECTIONS: StudioSection[] = [
  {
    id: 'mode',
    no: '01',
    label: 'CREATE',
    title: '生成模式',
    help: '选择与输入素材相符的创作方式，切换前先核对该模式需要的商品、模特或搭配参考图。',
    fields: [{ kind: 'pills', name: 'mode', label: '生成模式', options: GEN_MODE_OPTIONS }],
  },
  {
    id: 'reference',
    no: '02',
    label: 'REFERENCE',
    title: '平铺 / 人台图',
    help: UPLOAD_TIPS.join(' '),
    fields: [
      {
        kind: 'pills',
        name: 'referenceMode',
        label: '参考图类型',
        options: REFERENCE_MODE_OPTIONS,
      },
      {
        kind: 'upload',
        name: 'top',
        label: '上装',
        max: MAX_IMAGES,
        hint: '能看见整件的平铺或人台图',
      },
      {
        kind: 'upload',
        name: 'bottom',
        label: '下装',
        max: MAX_IMAGES,
        hint: '只换连体时可留空',
      },
    ],
  },
  {
    id: 'model',
    no: '03',
    label: 'REFERENCE',
    title: '选择模特参考图',
    required: true,
    help: '体型以这张模特图为准；大码或固定体型请上传自己的全身模特图（拍到小腿），并每次用同一张。',
    fields: [
      {
        kind: 'upload',
        name: 'model',
        label: '选择模特参考图',
        required: true,
        max: MAX_IMAGES,
        hint: '保留完整人物与姿势',
      },
    ],
  },
  {
    id: 'brief',
    no: '04',
    label: 'BRIEF',
    title: '商品卖点 & 要求',
    fields: [
      {
        kind: 'text',
        name: 'brief',
        label: '商品卖点 & 要求',
        maxLength: 2000,
        rows: 5,
        placeholder: '建议包含：产品名称、核心卖点、适用人群、期望场景、款式细节（有袖无袖 / 面料家族 / 领型 / 图上可见的拉链）',
      },
    ],
  },
  {
    id: 'style',
    no: '05',
    label: 'STYLE',
    title: '画面取向',
    help: '美只在光和景，货与上身效果守真。建议整组保持一致。',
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
    fields: [{ kind: 'photo-controls', name: 'controls', preserveName: 'preserve' }],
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
      },
    ],
  },
];
