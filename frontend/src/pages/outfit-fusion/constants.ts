import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = '搭配融图';

export const PAGE_HELP =
  '上传多件搭配图，可选参考图与模特图，用文字点名引用（搭配图1 / 参考图2 / 模特图3），一键融合成完整模特商拍。';

export const MAX_IMAGES = 6;

export const STYLE_OPTIONS: StudioOption[] = [
  { value: 'campaign', label: '宣传大片' },
  { value: 'balanced', label: '平衡' },
  { value: 'try-on', label: '真实试穿' },
];

/** 融合描述的快捷开关；关闭后由用户自行组织描述。 */
export const RECOMMEND_OPTIONS: StudioOption[] = [
  { value: 'on', label: '推荐搭配' },
  { value: 'off', label: '自己写' },
];

export const SECTIONS: StudioSection[] = [
  {
    id: 'upload',
    no: '01',
    label: 'REFERENCE',
    title: '上传素材',
    help: '搭配图放单品平铺，参考图放场景/构图，模特图放指定脸型；每类合计最多 6 张。',
    fields: [
      {
        kind: 'upload',
        name: 'outfit',
        label: '上传搭配图',
        required: true,
        max: MAX_IMAGES,
        hint: '保持内容清晰、边缘完整',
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
        hint: '尽量保留完整人物、脸部和姿势',
      },
    ],
  },
  {
    id: 'brief',
    no: '02',
    label: 'BRIEF',
    title: '融合描述',
    required: true,
    fields: [
      {
        kind: 'pills',
        name: 'recommend',
        label: '辅助',
        options: RECOMMEND_OPTIONS,
      },
      {
        kind: 'text',
        name: 'brief',
        label: '融合描述',
        required: true,
        maxLength: 2000,
        rows: 5,
        placeholder: '例：身穿搭配图1的上衣和搭配图2的半裙，面部遵循模特图3，场景参考参考图4',
      },
    ],
  },
  {
    id: 'style',
    no: '03',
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
    no: '04',
    label: 'CREATE',
    title: '专业摄影控制',
    fields: [
      { kind: 'photo-controls', name: 'controls', preserveName: 'preserve' },
    ],
  },
  {
    id: 'format',
    no: '05',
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
