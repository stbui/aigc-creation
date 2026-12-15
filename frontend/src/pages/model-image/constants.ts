import type { StudioSection } from '../../components/studio';

export const PAGE_TITLE = '模特图生图';

export const PAGE_HELP =
  '上传 1～8 张参考图并填写文本描述，一键生成风格演绎类图片；多图可用「图1 / 图2」点名引用。';

/** docs/005 8.1：帮助文案写 1～8 张、上传徽标写最多 6 张，此处统一按合计 6 张。 */
export const MAX_IMAGES = 6;

export const SECTIONS: StudioSection[] = [
  {
    id: 'upload',
    no: '01',
    label: 'PRODUCT',
    title: '参考图',
    required: true,
    help: 'JPG / PNG / WebP，单张 ≤10MB、≤36MP，不支持 GIF；合计最多 6 张。',
    fields: [
      {
        kind: 'upload',
        name: 'reference',
        label: '上传参考图',
        required: true,
        max: MAX_IMAGES,
        hint: '点击或拖拽上传，可用「图1」引用',
      },
    ],
  },
  {
    id: 'brief',
    no: '02',
    label: 'BRIEF',
    title: '文本描述',
    required: true,
    fields: [
      {
        kind: 'text',
        name: 'brief',
        label: '文本描述',
        required: true,
        maxLength: 2000,
        rows: 5,
        placeholder: '改动作；多图融合（以图1为主体，融合图2背景氛围）',
      },
    ],
  },
  {
    id: 'controls',
    no: '03',
    label: 'CREATE',
    title: '专业摄影控制',
    help: '每组均为单选，默认沿用主图；「跟参考图」仅在已上传参考图时才有意义。',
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
    no: '04',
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
