import { AppError } from '../../common/app.exception';
import type { CapabilityPlugin } from '../capability-plugin.type';
import { generateImageIntent } from '../model-mapping';
import { QUALITY_OPTIONS, RATIOS } from './param-options';

const ITEM_LABELS: Record<string, string> = {
  top: '上衣',
  bottom: '下装',
  dress: '连衣裙',
  outerwear: '外套',
  shoes: '鞋履',
  bag: '包袋',
  hat: '帽子',
  accessory: '配饰',
  socks: '袜品',
};

const ITEM_KEYS = new Set(Object.keys(ITEM_LABELS));
const OUTPUT_MODES = new Set(['items', 'board', 'both']);
const DISPLAY_LABELS: Record<string, string> = {
  flat_lay: '平铺俯拍',
  hanger: '衣架悬挂',
  mannequin: '隐形人台',
};
const ORIENTATION_LABELS: Record<string, string> = {
  image: '以上传图为准',
  prompt: '按提示词为准',
};
const PRESENTATION_LABELS: Record<string, string> = {
  studio: '棚拍平光',
  dimensional: '立体质感',
  snapshot: '立体拍摄',
};
const LIGHTING_LABELS: Record<string, string> = {
  inherit: '沿用主图',
  soft: '柔光顺光',
  back: '逆光',
  side_back: '侧逆光',
  side: '侧光',
  window: '自然窗光',
  dusk: '黄昏暖光',
  studio: '棚拍均匀光',
  hard: '硬光高对比',
};
const COMPLETION_LABELS: Record<string, string> = {
  light: '轻度补全',
  standard: '标准补全',
  strong: '强力补全',
};
const BACKGROUND_LABELS: Record<string, string> = {
  white: '纯白底',
  gray: '浅灰底',
  beige: '米色底',
  original: '原图色调',
};
const PRESERVE_LABELS: Record<string, string> = {
  texture: '面料纹理',
  pattern: '印花图案',
  drape: '褶皱垂坠',
  hardware: '五金辅料',
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseSelectedItems(raw: unknown): string[] {
  const value = text(raw);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 10);
    }
  } catch {
    // 兼容直接调用能力定义的逗号串。
  }
  return value.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 10);
}

function itemLabel(key: string, customItem: string): string {
  return key === 'custom' ? customItem || 'AI 自主判断的单品' : ITEM_LABELS[key] || key;
}

function selectedItemLabels(params: Record<string, any>): string[] {
  const customItem = text(params.customItem);
  const selected = parseSelectedItems(params.selectedItems)
    .filter((key) => ITEM_KEYS.has(key) || key === 'custom')
    .map((key) => itemLabel(key, customItem));
  return selected.length > 0 ? selected : ['AI 自主判断的单品'];
}

function outputModeText(mode: string, labels: string[]): string {
  if (mode === 'board') return `搭配拼版：将 ${labels.join('、')} 排成一张 OOTD 平铺图`;
  if (mode === 'both') return `逐件单图：每件单品各一张；另加一张包含 ${labels.join('、')} 的 OOTD 拼版图`;
  return `逐件单图：${labels.map((label) => `${label} 单独一张`).join('；')}`;
}

function parsePreserve(raw: unknown): string[] {
  const value = text(raw);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string' && item !== 'logo');
    }
  } catch {
    // 兼容逗号串。
  }
  return value.split(',').map((item) => item.trim()).filter((item) => item && item !== 'logo');
}

function parseOutputPlan(params: Record<string, any>): Array<{ key: string; label: string; kind: string }> {
  const labels = selectedItemLabels(params);
  const mode = text(params.outputMode) || 'items';
  const outputs: Array<{ key: string; label: string; kind: string }> = [];
  if (mode !== 'board') {
    labels.forEach((label, index) => outputs.push({ key: `item-${index + 1}`, label, kind: 'item' }));
  }
  if (mode === 'board' || mode === 'both') {
    outputs.push({ key: 'board', label: 'OOTD 搭配拼版', kind: 'board' });
  }
  return outputs;
}

export const OutfitFlatLay: CapabilityPlugin = {
  id: 'outfit_flat_lay',
  name: '实拍转平铺',
  group: 'ecommerce_gen',
  summary: '从穿搭实拍中提取单品，生成平铺、挂拍或隐形人台图。',
  sidebarHint: '上传穿搭图，提取单品生成商品图',
  mode: 'real',
  modality: 'image',
  model: { capability: 'image', operation: 'image_to_image', intent: generateImageIntent },
  creditCost: 10,
  inputs: 1,
  maxInputs: 3,
  inputImageMode: 'reference',
  inWorkbench: true,
  help: '同一款产品最多上传 3 张不同角度或细节图；每个输出任务独立计费与退款。',
  params: [
    { key: 'selectedItems', label: '要提取的单品', type: 'text', maxLength: 1000 },
    { key: 'customItem', label: '自定义单品', type: 'text', maxLength: 60 },
    {
      key: 'displayMethod', label: '展示方式', type: 'enum', default: 'flat_lay', options: [
        { value: 'flat_lay', label: '平铺俯拍' },
        { value: 'hanger', label: '衣架悬挂' },
        { value: 'mannequin', label: '隐形人台' },
      ],
    },
    {
      key: 'orientation', label: '朝向依据', type: 'enum', default: 'image', options: [
        { value: 'image', label: '以上传图为准' },
        { value: 'prompt', label: '按提示词为准' },
      ],
    },
    {
      key: 'presentation', label: '呈现效果', type: 'enum', default: 'studio', options: [
        { value: 'studio', label: '棚拍平光' },
        { value: 'dimensional', label: '立体质感' },
        { value: 'snapshot', label: '立体拍摄' },
      ],
    },
    {
      key: 'lighting', label: '布光', type: 'enum', default: 'inherit', options: [
        { value: 'inherit', label: '沿用主图' },
        { value: 'soft', label: '柔光顺光' },
        { value: 'back', label: '逆光' },
        { value: 'side_back', label: '侧逆光' },
        { value: 'side', label: '侧光' },
        { value: 'window', label: '自然窗光' },
        { value: 'dusk', label: '黄昏暖光' },
        { value: 'studio', label: '棚拍均匀光' },
        { value: 'hard', label: '硬光高对比' },
      ],
    },
    {
      key: 'outputMode', label: '输出形式', type: 'enum', default: 'items', options: [
        { value: 'items', label: '逐件单图' },
        { value: 'board', label: '搭配拼版' },
        { value: 'both', label: '两者都要' },
      ],
    },
    {
      key: 'completion', label: '遮挡补全强度', type: 'enum', default: 'standard', options: [
        { value: 'light', label: '轻度补全' },
        { value: 'standard', label: '标准补全' },
        { value: 'strong', label: '强力补全' },
      ],
    },
    {
      key: 'background', label: '输出底色', type: 'enum', default: 'white', options: [
        { value: 'white', label: '纯白底' },
        { value: 'gray', label: '浅灰底' },
        { value: 'beige', label: '米色底' },
        { value: 'original', label: '原图色调' },
      ],
    },
    { key: 'preserve', label: '必须保留', type: 'text', maxLength: 1000 },
    { key: 'description', label: '补充描述', type: 'text', maxLength: 500 },
    { key: 'caption', label: '配图文案', type: 'text', maxLength: 200 },
    { key: 'ratio', label: '画面比例', type: 'enum', default: '1:1', options: RATIOS },
    { key: 'size', label: '输出画质', type: 'enum', default: '1k', options: QUALITY_OPTIONS },
    { key: 'outputLabel', label: '输出标签', type: 'text', hidden: true, maxLength: 100 },
    { key: 'outputKind', label: '输出类型', type: 'text', hidden: true, maxLength: 20 },
    { key: 'itemLabel', label: '单品标签', type: 'text', hidden: true, maxLength: 60 },
    { key: 'batchId', label: '批次 ID', type: 'text', hidden: true, maxLength: 128 },
    { key: 'batchIndex', label: '批次序号', type: 'number', hidden: true, min: 1, max: 20, step: 1 },
    { key: 'batchSize', label: '批次数量', type: 'number', hidden: true, min: 1, max: 20, step: 1 },
  ],
  validateParams: (params) => {
    if (!OUTPUT_MODES.has(text(params.outputMode) || 'items')) {
      throw new AppError(40001, '输出形式无效', 400);
    }
  },
  outputPlan: (params) =>
    parseOutputPlan(params).map((output) => ({
      key: output.key,
      label: output.label,
      params: {
        outputLabel: output.label,
        outputKind: output.kind,
        itemLabel: output.kind === 'item' ? output.label : '',
      },
    })),
  buildPrompt: (params, refCount = 0) => {
    const labels = selectedItemLabels(params);
    const outputKind = text(params.outputKind) || 'item';
    const outputLabel = text(params.outputLabel) || labels[0] || '指定单品';
    const display = DISPLAY_LABELS[text(params.displayMethod)] || DISPLAY_LABELS.flat_lay;
    const orientation = ORIENTATION_LABELS[text(params.orientation)] || ORIENTATION_LABELS.image;
    const presentation = PRESENTATION_LABELS[text(params.presentation)] || PRESENTATION_LABELS.studio;
    const lighting = LIGHTING_LABELS[text(params.lighting)] || LIGHTING_LABELS.inherit;
    const completion = COMPLETION_LABELS[text(params.completion)] || COMPLETION_LABELS.standard;
    const background = BACKGROUND_LABELS[text(params.background)] || BACKGROUND_LABELS.white;
    const preserve = parsePreserve(params.preserve)
      .map((key) => PRESERVE_LABELS[key] || key)
      .filter(Boolean);
    const note = text(params.description);
    const caption = text(params.caption);
    const ratio = text(params.ratio) || '1:1';
    const quality = (text(params.size) || '1k').toUpperCase();
    const output = outputKind === 'board'
      ? `输出一张 OOTD 搭配拼版图，包含 ${labels.join('、')}，所有单品都要完整可辨识、互不遮挡。`
      : `只输出「${outputLabel}」这一件单品的独立成衣图，不输出其它单品，不输出拼图。`;

    return [
      '【任务】',
      '把穿搭实拍中的服装与配饰还原为可用于电商上架的成衣展示图。',
      output,
      `本次共有 ${Math.max(refCount, 1)} 张输入图，均为同一款产品的不同角度或细节参考。`,
      '',
      '【输入图与方向｜硬约束】',
      `朝向依据：${orientation}。如果上传图是正面就输出正面，是背面就输出背面；不要因为看不见而擅自脑补另一面。`,
      '所有输入图只用于确认商品的真实外观、结构、颜色、材质、纹理、标识和遮挡关系，不复制原图中的人物、背景、文字、水印或平台界面。',
      '成图必须完全没有 Logo、商标、品牌名称、吊牌标志或其它可识别标志；即使输入图中存在，也要移除或用自然的无标志细节替代。',
      '',
      '【展示与画面】',
      `展示方式：${display}；呈现效果：${presentation}；布光：${lighting}；输出底色：${background}。`,
      '商品完整居中，边缘自然，比例与结构准确，保持真实面料表现；不得拉伸、压扁、改款、增删部件或替换成其它品类。',
      `遮挡补全：${completion}。只补全头发、手臂、包带等遮挡导致的必要区域，补全结果必须符合输入图中可见的结构、材质和缝制逻辑。`,
      '',
      '【一致性与保留项】',
      preserve.length > 0
        ? `必须保留：${preserve.join('、')}；不得模糊、清除或重新设计这些细节。`
        : '必须保留面料纹理、印花图案、褶皱垂坠与五金辅料；不得保留或生成任何 Logo、商标、品牌名称或吊牌标志。',
      note ? `补充描述：${note}` : '',
      caption
        ? `配图文案只能使用「${caption}」，不得补写其它文字。`
        : '用户未提供配图文案，画面保持留白，不生成价格、卖点、品牌口号、标签或装饰性文字。',
      '',
      '【输出规格】',
      `画面比例：${ratio}；输出画质：${quality}。只输出当前任务要求的一张完整成图。`,
    ].filter(Boolean).join('\n');
  },
};
