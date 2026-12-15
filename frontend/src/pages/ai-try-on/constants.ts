import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = 'AI 试戴';

export const PAGE_HELP =
  '上传首饰、帽子等配饰商品图和模特图，一键生成模特试戴商拍图。';

export const MAX_IMAGES = 6;

export const CATEGORY_OPTIONS: StudioOption[] = [
  { value: 'bag', label: '包包' },
  { value: 'belt', label: '腰带腰链' },
  { value: 'necklace', label: '项链' },
  { value: 'glasses', label: '墨镜眼镜' },
  { value: 'watch', label: '手链手表' },
  { value: 'earring', label: '耳环' },
  { value: 'hat', label: '帽子' },
  { value: 'ring', label: '戒指' },
  { value: 'scarf', label: '围巾丝巾' },
  { value: 'hairpin', label: '发饰发箍' },
  { value: 'tie', label: '领带领结' },
  { value: 'glove', label: '手套' },
];

export const MODEL_MODE_OPTIONS: StudioOption[] = [
  { value: 'smart', label: '智能模特' },
  { value: 'reference', label: '参考模特图' },
];

export const SECTIONS: StudioSection[] = [
  {
    id: 'category',
    no: '01',
    label: 'CREATE',
    title: '商品品类',
    help: '品类决定商品图标题与上传提示文案，切换后请核对上传内容。',
    fields: [
      { kind: 'pills', name: 'category', label: '品类', options: CATEGORY_OPTIONS },
    ],
  },
  {
    id: 'product',
    no: '02',
    label: 'REFERENCE',
    title: '上传商品图',
    required: true,
    help: '建议上传多角度商品图；JPG / PNG / WebP，单张 ≤10MB、≤36MP，不支持 GIF。',
    fields: [
      {
        kind: 'upload',
        name: 'product',
        label: '上传包包商品图',
        required: true,
        max: MAX_IMAGES,
        hint: '展示商品全貌，多角度更稳',
      },
    ],
  },
  {
    id: 'model',
    no: '03',
    label: 'CREATE',
    title: '参考模特',
    fields: [
      { kind: 'pills', name: 'modelMode', label: '参考模特方式', options: MODEL_MODE_OPTIONS },
      {
        kind: 'upload',
        name: 'modelReference',
        label: '上传参考模特图（选择「参考模特图」时生效）',
        max: MAX_IMAGES,
        hint: '保留完整人物与姿势',
      },
      {
        kind: 'text',
        name: 'modelNote',
        label: '额外描述',
        maxLength: 2000,
        rows: 3,
        placeholder: '只写模特身份、姿态和场景；商品款式以商品图为准',
      },
    ],
  },
  {
    id: 'reference',
    no: '04',
    label: 'REFERENCE',
    title: '参考图',
    fields: [
      {
        kind: 'upload',
        name: 'reference',
        label: '上传参考图（非必填）',
        max: MAX_IMAGES,
        hint: '建议上传清晰的试戴效果',
      },
      {
        kind: 'text',
        name: 'referenceNote',
        label: '参考图描述',
        maxLength: 500,
        rows: 3,
        placeholder: '例：和参考图一致，按这个姿势和场景来；不要参考图里的那件商品',
      },
    ],
  },
  {
    id: 'controls',
    no: '05',
    label: 'CREATE',
    title: '专业摄影控制',
    fields: [{ kind: 'photo-controls', name: 'controls', preserveName: 'preserve' }],
  },
  {
    id: 'brief',
    no: '06',
    label: 'BRIEF',
    title: '补充要求',
    fields: [
      {
        kind: 'text',
        name: 'brief',
        label: '补充要求（非必填）',
        maxLength: 500,
        rows: 3,
        placeholder: '例：包带自然垂落；不要遮挡脸；金属扣保持原色',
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
      },
    ],
  },
];
