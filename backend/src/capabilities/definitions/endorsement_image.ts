import { AppError } from '../../common/app.exception';
import type { CapabilityPlugin } from '../capability-plugin.type';
import { generateImageIntent } from '../model-mapping';
import { QUALITY_OPTIONS, RATIOS } from './param-options';

const PRODUCT_TYPES: Record<string, string> = {
  smart: '智能识别',
  fashion: '服饰鞋包',
  beauty: '美妆个护',
  electronics: '数码电器',
  home: '家居日用',
  food: '食品饮料',
  accessory: '饰品配件',
  other: '其他商品',
};
const INTERACTIONS: Record<string, string> = {
  using: '使用中',
  holding: '手持展示',
  wearing: '穿戴上身',
  tasting: '品尝体验',
  presenting: '注视展示',
};
const PERSONA: Record<string, string> = {
  authentic: '真实素人',
  creator: '达人气质',
  professional: '专业形象',
  editorial: '生活杂志',
};
const SCENES: Record<string, string> = {
  home: '居家',
  outdoor: '户外',
  cafe: '咖啡馆',
  office: '办公',
  studio: '干净棚拍',
  street: '街拍',
};
const LAYOUTS: Record<string, string> = {
  full: '人物全貌',
  center: '产品居中',
  closeup: '使用特写',
};
const ETHNICITIES: Record<string, string> = {
  asian: '亚洲',
  western: '欧美',
  black: '黑人',
  mixed: '混合',
};
const GENDERS: Record<string, string> = {
  female: '女',
  male: '男',
  neutral: '中性',
};
const AGES: Record<string, string> = {
  youth: '青年',
  adult: '成年',
  mature: '成熟',
  teen: '少年感',
};
const FOCUSES: Record<string, string> = {
  product: '产品突出',
  person: '人物突出',
  balanced: '人货均衡',
};
const MARKETS: Record<string, string> = {
  mainland: '大陆',
  overseas: '海外',
  southeast_asia: '东南亚',
  global: '全球',
};

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function number(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function labelOf(map: Record<string, string>, value: unknown, fallback: string): string {
  return map[text(value)] || fallback;
}

export const EndorsementImage: CapabilityPlugin = {
  id: 'endorsement_image',
  name: '一键代言图',
  group: 'ecommerce_gen',
  summary: '上传商品图和人物设定，一键生成真人使用商品的代言图。',
  sidebarHint: '让真人自然使用你的商品，快速生成代言场景图',
  mode: 'real',
  modality: 'image',
  model: { capability: 'image', operation: 'image_to_image', intent: generateImageIntent },
  creditCost: 15,
  inputs: 1,
  maxInputs: 7,
  inputImageMode: 'reference',
  inWorkbench: true,
  help: '商品图最多 6 张，可选 1 张人物 / 姿势参考图；商品外形、材质、颜色和 LOGO 会按商品图保持一致。',
  params: [
    { key: 'productType', label: '产品类型', type: 'enum', default: 'smart', options: Object.entries(PRODUCT_TYPES).map(([value, label]) => ({ value, label })) },
    { key: 'interaction', label: '互动方式', type: 'enum', default: 'using', options: Object.entries(INTERACTIONS).map(([value, label]) => ({ value, label })) },
    { key: 'persona', label: '人物特点', type: 'enum', default: 'authentic', options: Object.entries(PERSONA).map(([value, label]) => ({ value, label })) },
    { key: 'scene', label: '场景背景', type: 'enum', default: 'home', options: Object.entries(SCENES).map(([value, label]) => ({ value, label })) },
    { key: 'layout', label: '排版方式', type: 'enum', default: 'full', options: Object.entries(LAYOUTS).map(([value, label]) => ({ value, label })) },
    { key: 'ethnicity', label: '人种肤色', type: 'enum', default: 'asian', options: Object.entries(ETHNICITIES).map(([value, label]) => ({ value, label })) },
    { key: 'gender', label: '性别风格', type: 'enum', default: 'female', options: Object.entries(GENDERS).map(([value, label]) => ({ value, label })) },
    { key: 'age', label: '年龄特点', type: 'enum', default: 'adult', options: Object.entries(AGES).map(([value, label]) => ({ value, label })) },
    { key: 'focus', label: '展示重点', type: 'enum', default: 'balanced', options: Object.entries(FOCUSES).map(([value, label]) => ({ value, label })) },
    { key: 'market', label: '目标市场', type: 'enum', default: 'mainland', options: Object.entries(MARKETS).map(([value, label]) => ({ value, label })) },
    { key: 'details', label: '细节补充', type: 'text', maxLength: 500 },
    { key: 'quantity', label: '生成套数', type: 'number', default: 1, min: 1, max: 4, step: 1 },
    { key: 'caption', label: '配图文案', type: 'text', maxLength: 200 },
    { key: 'ratio', label: '画面比例', type: 'enum', default: '3:4', options: RATIOS },
    { key: 'size', label: '输出画质', type: 'enum', default: '1k', options: QUALITY_OPTIONS },
    { key: 'personReferenceCount', label: '人物参考图数量', type: 'number', hidden: true, min: 0, max: 1, step: 1 },
    { key: 'outputIndex', label: '输出序号', type: 'number', hidden: true, min: 1, max: 4, step: 1 },
    { key: 'batchId', label: '批次 ID', type: 'text', hidden: true, maxLength: 128 },
    { key: 'batchIndex', label: '批次序号', type: 'number', hidden: true, min: 1, max: 4, step: 1 },
    { key: 'batchSize', label: '批次数量', type: 'number', hidden: true, min: 1, max: 4, step: 1 },
  ],
  validateParams: (params) => {
    const quantity = number(params.quantity, 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) {
      throw new AppError(40001, '生成套数必须是 1 到 4 之间的整数', 400);
    }
    const personReferenceCount = number(params.personReferenceCount, 0);
    if (!Number.isInteger(personReferenceCount) || personReferenceCount < 0 || personReferenceCount > 1) {
      throw new AppError(40001, '人物参考图数量无效', 400);
    }
  },
  outputPlan: (params) => {
    const quantity = Math.min(4, Math.max(1, Math.floor(number(params.quantity, 1))));
    return Array.from({ length: quantity }, (_, index) => ({
      key: `endorsement-${index + 1}`,
      label: `代言图 ${index + 1}`,
      params: { outputIndex: index + 1 },
    }));
  },
  buildPrompt: (params, refCount = 0) => {
    const personReferenceCount = Math.min(1, Math.max(0, Math.floor(number(params.personReferenceCount, 0))));
    const productCount = Math.max(1, refCount - personReferenceCount);
    const details = text(params.details);
    const caption = text(params.caption);
    const outputIndex = Math.max(1, Math.floor(number(params.outputIndex, 1)));
    const ratio = text(params.ratio) || '3:4';
    const quality = (text(params.size) || '1k').toUpperCase();

    return [
      '【任务】',
      `生成第 ${outputIndex} 张真人商品代言图：让真实人物自然地${labelOf(INTERACTIONS, params.interaction, '使用商品')}，画面要像专业商业摄影，不要像拼贴或换脸。`,
      `商品参考图共 ${productCount} 张，${personReferenceCount ? '最后 1 张是人物 / 姿势参考图。' : '没有人物参考图，请按人物设定自然创作。'}`,
      '',
      '【商品一致性｜最高优先级】',
      '商品必须严格依据商品参考图生成：外形、结构、材质、颜色、纹理、尺寸比例、包装与 LOGO 均保持一致，不得改款、变色、替换商品、遮挡 LOGO 或生成新的品牌标识。',
      '商品参考图只用于锁定商品本身，不复制其中的人物、背景、文字、水印或排版；如果多张商品图存在角度差异，以能清楚看到商品细节的图为准并保持同一件商品。',
      personReferenceCount
        ? '人物参考图只参考人物气质、姿势和构图关系，绝不能把人物参考图里的商品带入画面，也不能替换当前商品。'
        : '',
      '',
      '【人物与场景】',
      `产品类型：${labelOf(PRODUCT_TYPES, params.productType, '智能识别')}；人物特点：${labelOf(PERSONA, params.persona, '真实素人')}；人种肤色：${labelOf(ETHNICITIES, params.ethnicity, '亚洲')}；性别风格：${labelOf(GENDERS, params.gender, '中性')}；年龄特点：${labelOf(AGES, params.age, '成年')}。`,
      `场景背景：${labelOf(SCENES, params.scene, '居家')}；排版方式：${labelOf(LAYOUTS, params.layout, '人物全貌')}；展示重点：${labelOf(FOCUSES, params.focus, '人货均衡')}；目标市场：${labelOf(MARKETS, params.market, '大陆')}。`,
      '人物动作必须符合商品的正确使用方式，手指、肢体、商品接触关系自然，人物脸部与身体比例正常，不生成明星脸或现实人物仿冒效果。',
      details ? `细节补充：${details}` : '',
      '',
      '【文字与输出】',
      caption ? `画面文案只能使用「${caption}」，不得增加其它文字。` : '未填写配图文案，画面保持留白，不生成价格、卖点、品牌口号或装饰性文字。',
      `画面比例：${ratio}；输出画质：${quality}。只输出一张完整代言图。`,
    ].filter(Boolean).join('\n');
  },
};
