import { Palette, PersonStanding, WandSparkles, type LucideIcon } from 'lucide-react';
import type {
  SourceField,
  SourceFieldGroup,
  SourceOption,
  SourceToolConfig,
  SourceToolGroup,
  SourceUploadSlot,
} from './types';
import { IMAGE_CONFIG_OVERRIDES } from './image-config';
import { POD_CONFIG_OVERRIDES } from './pod-config';

export const SOURCE_GROUP_LABELS: Record<SourceToolGroup, string> = {
  model: '模特图',
  pod: '图片 POD',
  image: '图片工具',
};

// 纯前端配置，不参与能力目录、模型选路或积分定价。
export const SOURCE_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
export const SOURCE_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const QUALITY_OPTIONS: SourceOption[] = [
  { value: 'natural', label: '自然还原' },
  { value: 'commercial', label: '商业质感' },
  { value: 'editorial', label: '杂志大片' },
];
const RATIO_OPTIONS: SourceOption[] = [
  { value: 'original', label: '原图比例' },
  ...['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '1:2', '2:1', '21:9'].map((value) => ({ value, label: value })),
];
const OUTPUT_OPTIONS: SourceOption[] = [
  { value: '1', label: '1 张' },
  { value: '2', label: '2 张' },
  { value: '3', label: '3 张' },
  { value: '4', label: '4 张' },
  { value: '6', label: '6 张' },
  { value: '8', label: '8 张' },
];
const STYLE_OPTIONS: SourceOption[] = [
  { value: 'clean', label: '干净自然' },
  { value: 'campaign', label: '宣传大片' },
  { value: 'editorial', label: '时尚杂志' },
  { value: 'minimal', label: '极简留白' },
];
const CAMERA_OPTIONS: SourceOption[] = [
  { value: 'front', label: '正面' },
  { value: 'three-quarter', label: '正侧 45°' },
  { value: 'side', label: '正侧面' },
  { value: 'back', label: '背面' },
  { value: 'detail', label: '细节特写' },
];

const icons: Record<SourceToolGroup, LucideIcon> = {
  model: PersonStanding,
  pod: Palette,
  image: WandSparkles,
};

const modelTools = [
  ['real-tryon', '真人图试衣', '上传真人服饰图和模特图，完成自然换装。'],
  ['swap-model', 'AI 换模特', '保留服装与构图，替换模特身份与人物特征。'],
  ['face-swap', 'AI 换脸', '只替换人脸特征，保持身体、服装和背景稳定。'],
  ['scene-swap', '模拍换景', '保留人物与服装，切换拍摄场景和氛围。'],
  ['garment-set', '服饰商拍套图', '一套服装生成正侧背与细节组成的商拍套图。'],
  ['lookbook', '服饰种草图', '为服饰搭配场景与文案，生成种草内容。'],
  ['scene-match', 'AI 配景', '根据款式图匹配合适的商业场景。'],
  ['set-fission', '套图裂变', '从一张模特图扩展姿势、场景和视觉方向。'],
  ['garment-recolor', '服饰换色', '保留服装结构，快速尝试多种配色。'],
  ['body-adjust', '模特塑形', '调整身材比例与体态，保持脸和服装不变。'],
  ['change-pose', '模特换姿势', '为同一模特生成多组姿势与构图。'],
  ['camera-lens', '相机镜头', '用摄影参数重新组织机位、景别和光线。'],
  ['shoe-tryon', '鞋靴试穿', '把鞋靴商品自然替换到模特脚上。'],
  ['exclusive-shoot', '专属模特套拍', '选专属模特，上传 1～5 款服装，一次批量出正侧背 × 手势的整组商拍图。'],
] as const;

const podTools = [
  ['print-crop', '图案裁剪'], ['pattern-extract', '印花提取'], ['allover-extract', '满印提取'],
  ['material-bond', '素材粘合'], ['seamless-pattern', '四方连续图'], ['print-design', 'AI 印花设计'],
  ['skin-design', '产品皮肤设计'], ['fulfillment-art', '履约制图'], ['image-variant', '图裂变'],
  ['style-transfer', '风格转绘'], ['local-replace', '局部替换'], ['print-mockup', '印花效果图'],
  ['smart-cutout', '智能抠图'], ['product-main', '商品主图'], ['targeted-replace', '定向替换图'],
  ['product-size', '商品尺寸图'], ['scene-image', '场景图'], ['pod-title', 'POD 标题提取'],
  ['print-ip-check', '印花侵权检测'],
] as const;

const imageTools = [
  ['ai-edit', 'AI 万能改图'], ['multi-image-fusion', '通用多图融合'], ['photo-style-transfer', '通用风格转换'],
  ['lineart-studio', '线稿提取与上色'], ['product-explode', '产品分解图'], ['product-pile', '商品堆品图'],
  ['pre-check', '投前检测'], ['ai-cutout', 'AI 抠图'], ['logo-design', '设计 Logo'], ['smart-layout', '智能版式适配'],
  ['white-bg-pro', '商品白底图（批量）'], ['id-photo', '证件照制作'], ['hand-foot-repair', '手脚修复'],
  ['garment-repair', '服饰修复'], ['shoe-repair', '鞋靴修复'], ['lossless-resize', '无损改尺寸'],
  ['text-retouch', '无痕改字'], ['eraser-pen', '消除笔'], ['image-translate-pro', '通用图片翻译'],
  ['profile-photo', 'AI 职业形象照'], ['art-portrait', 'AI 艺术写真照'],
] as const;

const text = (id: string, label: string, description: string, defaultValue = ''): SourceField => ({
  id,
  label,
  kind: 'text',
  description,
  maxLength: 500,
  defaultValue,
});
const select = (id: string, label: string, options: SourceOption[], defaultValue?: string): SourceField => ({
  id,
  label,
  kind: 'select',
  options,
  defaultValue: defaultValue ?? options[0]?.value,
});
const multi = (id: string, label: string, options: SourceOption[], defaultValue?: string[]): SourceField => ({
  id,
  label,
  kind: 'multi',
  options,
  defaultValue: defaultValue ?? [],
});
const toggle = (id: string, label: string, defaultValue = false, description?: string): SourceField => ({
  id,
  label,
  kind: 'toggle',
  defaultValue,
  description,
});

function uploadsFor(slug: string, group: SourceToolGroup): SourceUploadSlot[] {
  if (slug === 'real-tryon') return [
    { id: 'garment', label: '真人服饰图', required: true, max: 6, description: '上传能看清整件服装的图片。' },
    { id: 'model', label: '模特图', required: true, max: 1, description: '选择模特库或上传本地模特图。' },
  ];
  if (slug === 'swap-model') return [
    { id: 'source', label: '原模特图', required: true, max: 10 },
    { id: 'target', label: '目标模特参考图', required: true, max: 1 },
  ];
  if (slug === 'face-swap') return [
    { id: 'source', label: '原模特图', required: true, max: 10 },
    { id: 'face', label: '目标人脸', required: true, max: 1 },
  ];
  if (slug === 'scene-swap') return [
    { id: 'model', label: '模特图', required: true, max: 8 },
    { id: 'scene', label: '场景图', required: true, max: 6 },
  ];
  if (slug === 'garment-set') return [
    { id: 'garment', label: '服饰图', required: true, max: 5 },
    { id: 'model', label: '模特图', required: true, max: 1 },
  ];
  if (slug === 'lookbook') return [
    { id: 'garment', label: '服饰图', required: true, max: 10 },
    { id: 'scene', label: '场景参考图', max: 6 },
  ];
  if (slug === 'set-fission') return [
    { id: 'model', label: '模特图', required: true, max: 5 },
    { id: 'reference', label: '参考图', max: 6 },
    { id: 'pose', label: '姿势参考图', max: 1 },
    { id: 'scene', label: '场景参考图', max: 1 },
  ];
  if (slug === 'shoe-tryon') return [
    { id: 'shoe', label: '鞋靴商品图', required: true, max: 6 },
    { id: 'model', label: '模特参考图', required: true, max: 1 },
  ];
  if (slug === 'body-adjust' || slug === 'change-pose' || slug === 'camera-lens' || slug === 'garment-recolor') {
    return [{ id: 'source', label: group === 'model' ? '模特图' : '原图', required: true, max: 10 }];
  }
  if (group === 'model') return [{ id: 'source', label: '款式图', required: true, max: 10 }];
  if (slug === 'multi-image-fusion' || slug === 'product-pile' || slug === 'smart-layout') {
    return [{ id: 'source', label: '上传素材', required: true, max: 10 }];
  }
  return [{ id: 'source', label: '上传图片', required: true, max: 6 }];
}

function groupsFor(slug: string, group: SourceToolGroup): SourceFieldGroup[] {
  const common = [
    select('style', '画面取向', STYLE_OPTIONS, 'clean'),
    select('ratio', '画面比例', RATIO_OPTIONS, 'original'),
    select('count', '生成数量', OUTPUT_OPTIONS, '1'),
  ];
  if (slug === 'real-tryon') return [
    { id: 'tryon', label: '试衣方式', fields: [select('mode', '生成模式', [{ value: 'standard', label: '常规成衣试穿' }, { value: 'detail', label: '细节试穿' }]), toggle('preserve', '人物 / 商品结构保真', true)] },
    { id: 'camera', label: '专业摄影控制', fields: [multi('camera', '机位', CAMERA_OPTIONS, ['front']), select('lighting', '布光', QUALITY_OPTIONS)] },
    { id: 'output', label: '出图配置', fields: common },
    { id: 'notes', label: '补充要求', fields: [text('brief', '补充要求', '可描述姿势、场景和商品细节。')] },
  ];
  if (slug === 'swap-model') return [
    { id: 'model', label: '换模特设置', fields: [toggle('repair', '自动修复手脚', true), toggle('fit', '自然贴合脸朝向与姿势', true)] },
    { id: 'camera', label: '摄影控制', fields: [multi('camera', '机位', CAMERA_OPTIONS, ['front']), toggle('preserve', '保留服装与构图', true)] },
    { id: 'output', label: '出图配置', fields: common },
    { id: 'notes', label: '补充要求', fields: [text('brief', '补充要求', '例如：保持发型、肤色或背景不变。')] },
  ];
  if (slug === 'face-swap') return [
    { id: 'face', label: '换脸方案', fields: [select('plan', '换脸方案', [{ value: 'natural', label: '自然换脸' }, { value: 'detail', label: '细节保真' }, { value: 'identity', label: '强化身份特征' }]), toggle('preserve', '保留身体、服装、姿势与背景', true)] },
    { id: 'output', label: '出图配置', fields: common },
    { id: 'notes', label: '补充要求', fields: [text('brief', '额外描述', '可补充希望保留的面部细节。')] },
  ];
  if (slug === 'scene-swap') return [
    { id: 'scene', label: '光照与时段', fields: [select('light', '光照方向', [{ value: 'soft', label: '柔和顺光' }, { value: 'side', label: '侧光' }, { value: 'back', label: '逆光' }]), select('time', '时段', [{ value: 'day', label: '白天' }, { value: 'sunset', label: '日落' }, { value: 'night', label: '夜景' }]), toggle('preserve', '保留人物与服装', true)] },
    { id: 'output', label: '出图配置', fields: common },
    { id: 'notes', label: '补充要求', fields: [text('brief', '补充要求', '描述场景融合和光影要求。')] },
  ];
  if (slug === 'garment-set') return [
    { id: 'shoot', label: '拍摄角度', fields: [multi('camera', '角度选择', CAMERA_OPTIONS, ['front', 'three-quarter', 'side']), select('quality', '画面取向', QUALITY_OPTIONS, 'commercial')] },
    { id: 'notes', label: '商品信息', fields: [text('sellingPoints', '商品卖点与要求', '描述面料、版型、细节和需要强调的卖点。')] },
    { id: 'output', label: '出图配置', fields: common },
  ];
  if (slug === 'lookbook') return [
    { id: 'copy', label: '内容方向', fields: [select('copyStyle', '文案风格', [{ value: 'daily', label: '日常种草' }, { value: 'editorial', label: '杂志感' }, { value: 'selling', label: '卖点导向' }]), text('sellingPoints', '商品卖点与要求', '上传商品图后可整理材质、版型和使用场景。')] },
    { id: 'output', label: '出图配置', fields: common },
  ];
  if (slug === 'scene-match') return [
    { id: 'scene', label: '配景方式', fields: [select('sceneMode', '场景来源', [{ value: 'smart', label: 'AI 智能匹配' }, { value: 'catalog', label: '自选场景' }, { value: 'upload', label: '参考图匹配' }]), toggle('lockPose', '锁定姿势与构图', true)] },
    { id: 'camera', label: '专业摄影控制', fields: [select('quality', '画面取向', QUALITY_OPTIONS, 'commercial'), toggle('preserve', '商品结构保真', true)] },
    { id: 'notes', label: '补充要求', fields: [text('brief', '补充要求', '描述场景氛围、品牌调性和构图。')] },
  ];
  if (slug === 'set-fission') return [
    { id: 'fission', label: '裂变方向', fields: [multi('directions', '选择裂变方向', [{ value: 'pose', label: '姿势变化' }, { value: 'scene', label: '场景变化' }, { value: 'styling', label: '造型变化' }, { value: 'camera', label: '镜头变化' }], ['pose']), select('pose', '指定姿势', [{ value: 'runway', label: '秀场模特步' }, { value: 'standing', label: '优美站姿' }, { value: 'look-back', label: '行走回望' }, { value: 'sit', label: '坐倚整理' }])] },
    { id: 'notes', label: '补充要求', fields: [text('brief', '补充要求', '姿势参考图上传后可进一步说明动作。')] },
  ];
  if (slug === 'garment-recolor') return [{ id: 'color', label: '换色设置', fields: [multi('colors', '替换颜色', [{ value: 'black', label: '黑色' }, { value: 'white', label: '白色' }, { value: 'red', label: '红色' }, { value: 'blue', label: '蓝色' }, { value: 'green', label: '绿色' }], ['black'])] }];
  if (slug === 'body-adjust') return [{ id: 'body', label: '身材调整', fields: [multi('body', '整体身材', [{ value: 'slim', label: '纤细' }, { value: 'tall', label: '显高' }, { value: 'balanced', label: '匀称' }, { value: 'plus', label: '大码比例' }], ['balanced']), text('local', '局部微调', '可描述肩宽、腰线、腿部比例等细节。')] }];
  if (slug === 'change-pose') return [{ id: 'pose', label: '姿势与构图', fields: [multi('angles', '快捷角度', CAMERA_OPTIONS, ['front']), multi('gestures', '快捷手势', [{ value: 'natural', label: '自然垂手' }, { value: 'hip', label: '单手叉腰' }, { value: 'walk', label: '行走摆臂' }, { value: 'look', label: '回望' }], ['natural']), toggle('recommend', '爆款风格推荐', false)] }];
  if (slug === 'camera-lens') return [{ id: 'camera', label: '摄影参数', fields: [select('angle', '拍摄角度', CAMERA_OPTIONS), select('shot', '景别', [{ value: 'wide', label: '远景' }, { value: 'full', label: '全身' }, { value: 'half', label: '半身' }, { value: 'close', label: '特写' }]), select('lens', '镜头', [{ value: 'standard', label: '标准镜头' }, { value: 'wide', label: '广角' }, { value: 'tele', label: '长焦' }]), select('light', '布光方式', QUALITY_OPTIONS)] }];
  if (slug === 'shoe-tryon') return [{ id: 'tryon', label: '试穿设置', fields: [toggle('preserve', '人物与场景保真', true), select('angle', '脚部角度', [{ value: 'natural', label: '自然站姿' }, { value: 'detail', label: '鞋面特写' }])] }];

  if (group === 'pod') return [
    { id: 'operation', label: '创作设置', fields: [select('style', '创作风格', STYLE_OPTIONS), toggle('preserve', '保留原图结构', true), text('brief', '创作要求', '描述图案、材质、排版或替换范围。')] },
  ];
  return [
    { id: 'operation', label: '创作设置', fields: [select('style', '创作风格', STYLE_OPTIONS), toggle('preserve', '保留原图结构', true), text('brief', '创作要求', '描述希望调整的内容、风格和边界。')] },
  ];
}

function uploadsForTool(slug: string, group: SourceToolGroup): SourceUploadSlot[] {
  return uploadsFor(slug, group);
}

function makeTool(
  group: SourceToolGroup,
  slug: string,
  name: string,
  summary: string,
): SourceToolConfig {
  const override = group === 'pod' ? POD_CONFIG_OVERRIDES[slug] : group === 'image' ? IMAGE_CONFIG_OVERRIDES[slug] : undefined;
  const groups = override?.groups ?? groupsFor(slug, group);
  return {
    slug,
    name,
    group,
    icon: group === 'model' ? icons.model : group === 'pod' ? icons.pod : icons.image,
    summary,
    heroLabel: group === 'model' ? 'MODEL / STUDIO' : group === 'pod' ? 'POD / WORKFLOW' : 'IMAGE / LAB',
    uploads: (override?.uploads ?? uploadsForTool(slug, group)).map((slot) => ({ accept: 'image/jpeg,image/png,image/webp', ...slot })),
    groups,
    portraitThemePicker: override?.portraitThemePicker,
    editor: slug === 'hand-foot-repair' || slug === 'garment-repair' || slug === 'shoe-repair' || slug === 'eraser-pen' ? 'mask' : slug === 'text-retouch' ? 'text-region' : undefined,
    actionLabel: slug === 'pre-check' ? '开始检测' : slug === 'eraser-pen' ? '开始消除' : undefined,
    steps: ['上传素材', '调整配置', '检查预览'],
  };
}

export const SOURCE_TOOLS: SourceToolConfig[] = [
  ...modelTools.map(([slug, name, summary]) => makeTool('model', slug, name, summary)),
  ...podTools.map(([slug, name]) => makeTool('pod', slug, name, `${name}的配置工作台。`)),
  ...imageTools.map(([slug, name]) => makeTool('image', slug, name, `${name}的配置工作台。`)),
];

export const SOURCE_TOOL_MAP = new Map(SOURCE_TOOLS.map((tool) => [tool.slug, tool]));

export const SOURCE_TOOL_GROUPS: { id: SourceToolGroup; label: string; items: SourceToolConfig[] }[] = (
  ['model', 'pod', 'image'] as SourceToolGroup[]
).map((id) => ({ id, label: SOURCE_GROUP_LABELS[id], items: SOURCE_TOOLS.filter((tool) => tool.group === id) }));

export const SOURCE_TOOL_FIELD_LIBRARY = { QUALITY_OPTIONS, RATIO_OPTIONS, OUTPUT_OPTIONS };
