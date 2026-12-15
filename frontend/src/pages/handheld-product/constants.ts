import type { StudioOption, StudioSection } from '../../components/studio';

export const PAGE_TITLE = '手持商品';

export const PAGE_HELP =
  '上传一张商品图，选择智能生成或从手持模特库挑选模特（含亚洲 / 欧美人种），一键生成多姿势手持商品商拍图。';

export const MAX_IMAGES = 6;

export const MODE_OPTIONS: StudioOption[] = [
  { value: 'smart', label: '智能生成' },
  { value: 'library', label: '手持模特库' },
];

export const MODE_HINT: Record<string, string> = {
  smart: '一键生成多姿势手持商品图：深度解析商品，自动生成匹配的模特和场景。',
  library: '从手持模特库挑选模特（含亚洲 / 欧美人种），姿势与场景按所选模特出图。',
};

export const SECTIONS: StudioSection[] = [
  {
    id: 'product',
    no: '01',
    label: 'PRODUCT',
    title: '手持商品',
    required: true,
    help: '请上传清晰且能够尽量展示商品全貌的图片，建议多角度；JPG / PNG / WebP，单张 ≤10MB、≤36MP，不支持 GIF。',
    fields: [
      {
        kind: 'upload',
        name: 'product',
        label: '上传手持商品图',
        required: true,
        max: MAX_IMAGES,
        hint: '展示商品全貌，多角度更稳',
      },
    ],
  },
  {
    id: 'mode',
    no: '02',
    label: 'CREATE',
    title: '生成方式',
    fields: [{ kind: 'pills', name: 'mode', label: '模式', options: MODE_OPTIONS }],
  },
  {
    id: 'controls',
    no: '03',
    label: 'CREATE',
    title: '专业摄影控制',
    fields: [{ kind: 'photo-controls', name: 'controls', preserveName: 'preserve' }],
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
