/**
 * 视频创作工作台（参考页 aifantas.com/generate）静态交互常量。
 *
 * 所有模型 / 参数 / 参考模式 / 运镜 / 模板数据来自对参考页真实渲染的抓取，
 * 页面完全本地状态驱动，不依赖后端 capabilities 或任何接口。
 */

export { PROMPT_TEMPLATES, PROMPT_CATEGORIES } from './data.prompts';
export { VIDEO_TEMPLATES, SUBJECT_PRESETS } from './data.templates';

export type { PromptTemplate } from './data.prompts';
export type { VideoTemplate, SubjectPreset } from './data.templates';

/** 顶部模式页签（参考页顺序）。 */
export const WORKSPACE_TABS = [
  '图片生成',
  '视频生成',
  '视频复刻',
  '动作控制',
  '数字人',
  '深度视频',
] as const;

export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

export const DEFAULT_WORKSPACE_TAB = '视频生成' as const satisfies WorkspaceTab;

export const ENGINE_TITLE = 'Omni——全新引擎、全能指令、全面掌控';
export const ENGINE_DESC = '融合多种视觉元素（图片、视频、主体），创造全新动态影像';
export const ENGINE_DEMO_LABEL = 'Omni 多模态演示 · 点击浏览预制模板';

/** 真实参考模式（第二排模式胶囊）：首尾帧 / 多图视频参考；极致档位追加视频编辑、视频延长。 */
export interface ReferenceMode {
  id: string;
  label: string;
  /** 上传区文案 */
  addLabel: string;
  /** 仅极致档位可用 */
  extremeOnly?: boolean;
}

export const REFERENCE_MODES: readonly ReferenceMode[] = [
  { id: 'first-last', label: '首尾帧', addLabel: '添加 首尾帧图' },
  { id: 'multi-ref', label: '多图/视频参考', addLabel: '图 / 视频' },
  { id: 'video-edit', label: '视频编辑', addLabel: '图 / 视频', extremeOnly: true },
  { id: 'video-extend', label: '视频延长', addLabel: '图 / 视频', extremeOnly: true },
];

export const DEFAULT_REFERENCE_MODE = 'first-last';

/** 第一排快捷指令胶囊：点击后用对应示例提示词替换输入框内容（参考页实测行为）。 */
export interface QuickCommand {
  id: string;
  label: string;
  prompt: string;
}

export const QUICK_COMMANDS: readonly QuickCommand[] = [
  {
    id: 'subject',
    label: '图片/主体参考',
    prompt:
      '让 @图1 中的主体在自然光影下做出流畅连贯的动作，保持服装、五官与环境色调高度一致，电影级推进镜头。',
  },
  {
    id: 'i2v',
    label: '图生视频',
    prompt:
      '以当前首帧画面为起点，镜头缓慢推近，主体衣袂与发丝随微风自然飘动，景深渐变，光线细腻流动。',
  },
  {
    id: 'instruct',
    label: '指令变换',
    prompt:
      '将画面主体的色调与环境氛围转化为赛博霓虹雨夜质感，保留原有构图与人物动作节奏，加强金属高光反射。',
  },
  {
    id: 'video-ref',
    label: '视频参考',
    prompt:
      '参考已上传视频的镜头调度、景别切换与运动节奏，替换为清晰写实的夜景都市氛围并开启音画同步。',
  },
];

/** 模型档位：快速 / 均衡 / 极致。 */
export type TierKey = 'fast' | 'balanced' | 'extreme';

export interface ModelTier {
  key: TierKey;
  label: string;
  /** 模型面板里档位行展示的价格 */
  listPrice: number;
  /** 模型卡主名 */
  modelName: string;
  /** 模型卡描述 */
  desc: string;
  /** 提示词上限 */
  promptMax: number;
  /** 底部「生成」积分 */
  price: number;
  /** 底部「会员 ✦」积分 */
  memberPrice: number;
  /** 该档位额外可用的参考模式 */
  extraModeIds: readonly string[];
}

export const MODEL_TIERS: Record<TierKey, ModelTier> = {
  fast: {
    key: 'fast',
    label: '快速',
    listPrice: 85,
    modelName: 'Seedance 2.0 Mini',
    desc: '适合：用图、参考视频和音频一起做产品连镜短片。推荐：首尾帧、带音效的 4 到 15 秒产品展示，此档到 720P。',
    promptMax: 5000,
    price: 85,
    memberPrice: 44,
    extraModeIds: [],
  },
  balanced: {
    key: 'balanced',
    label: '均衡',
    listPrice: 282,
    modelName: 'Seedance 2.0 均衡',
    desc: '稳定出视频，支持 4 / 5 / 6 / 7。',
    promptMax: 20000,
    price: 256,
    memberPrice: 232,
    extraModeIds: [],
  },
  extreme: {
    key: 'extreme',
    label: '极致',
    listPrice: 675,
    modelName: 'Seedance 2.5 极致',
    desc: '稳定出视频，支持 4 / 5 / 6 / 7。',
    promptMax: 20480,
    price: 613,
    memberPrice: 557,
    extraModeIds: ['video-edit', 'video-extend'],
  },
};

export const TIER_ORDER: readonly TierKey[] = ['fast', 'balanced', 'extreme'];

/** 模型列表（参考页模型面板抓取）。 */
export interface ModelListItem {
  name: string;
  /** 速度标签（快速 / 普通 / 极速） */
  speed?: string;
  /** 其他徽标（NEW / 原生音频 / 多模态 / 4K / MAX / 1080P） */
  badges?: readonly string[];
  memberSave?: string;
  pricing?: string;
  resolutions: string;
  durations: string;
  eta: string;
}

export const MODEL_LIST: readonly ModelListItem[] = [
  {
    name: 'Seedance 2.0 Mini',
    speed: '快速',
    memberSave: '开通会员省 90%',
    resolutions: '480P / 720P',
    durations: '4~15S',
    eta: '~35s',
  },
  {
    name: 'Seedance 2.0',
    speed: '快速',
    memberSave: '开通会员省 15%',
    resolutions: '480P / 720P',
    durations: '4~15S',
    eta: '~35s',
  },
  {
    name: 'Grok Imagine Video 1.5',
    speed: '快速',
    memberSave: '开通会员省 15%',
    resolutions: '480P',
    durations: '6S',
    eta: '~60s',
  },
  {
    name: 'Seedance 2.0 Face',
    memberSave: '开通会员省 15%',
    resolutions: '480P / 720P',
    durations: '4~15S',
    eta: '~40s',
  },
  {
    name: 'Kling O3',
    badges: ['NEW'],
    speed: '普通',
    pricing: '按实际 Token 结算',
    resolutions: '720P / 1080P / 4K',
    durations: '3~15S',
    eta: '~157s',
  },
  {
    name: 'Vidu Q3',
    badges: ['NEW'],
    speed: '快速',
    memberSave: '开通会员省 15%',
    resolutions: '540P / 720P / 1080P',
    durations: '4–16S',
    eta: '~90s',
  },
  {
    name: 'PixVerse V6',
    badges: ['NEW'],
    speed: '普通',
    pricing: '按实际 Token 结算',
    resolutions: '360P / 540P / 720P / 1080P',
    durations: '1~15S',
    eta: '~157s',
  },
  {
    name: 'MiniMax H3',
    badges: ['NEW'],
    speed: '普通',
    pricing: '按实际 Token 结算',
    resolutions: '768P / 2K',
    durations: '4~15S',
    eta: '~157s',
  },
  {
    name: 'HappyHorse 1.1',
    badges: ['NEW'],
    speed: '普通',
    pricing: '按实际 Token 结算',
    resolutions: '720P / 1080P',
    durations: '3~15S',
    eta: '~157s',
  },
  {
    name: 'FLUX 3 Video',
    badges: ['NEW', '极速', '原生音频'],
    memberSave: '开通会员省 15%',
    resolutions: '720P / 1080P',
    durations: '5~20S',
    eta: '~300s',
  },
  {
    name: 'Seedance 2.5',
    badges: ['NEW', '原生音频'],
    speed: '快速',
    memberSave: '开通会员省 62%',
    resolutions: '480P / 720P',
    durations: '4~30S',
    eta: '~360s',
  },
  {
    name: 'Wan 3.0',
    badges: ['NEW', '1080P', '原生音频'],
    speed: '快速',
    memberSave: '开通会员省 15%',
    resolutions: '480P / 720P / 1080P',
    durations: '2~30S',
    eta: '~300s',
  },
  {
    name: 'Gemini Omni 1.1 Flash',
    badges: ['NEW', '多模态'],
    speed: '快速',
    memberSave: '开通会员省 10%',
    resolutions: '360P / 720P / 1080P / 4K',
    durations: 'AUTO',
    eta: '~600s',
  },
  {
    name: 'MiniMax H3 Max',
    badges: ['NEW', 'MAX'],
    speed: '极速',
    memberSave: '开通会员省 10%',
    resolutions: '480P / 768P',
    durations: '5~15S',
    eta: '~900s',
  },
  {
    name: 'Vidu Q4',
    badges: ['NEW'],
    speed: '普通',
    memberSave: '开通会员省 40%',
    resolutions: '540P / 720P / 1080P / 2K / 4K',
    durations: '3~16S',
    eta: '~170s',
  },
  {
    name: 'Wan 3.0 Video Prime',
    badges: ['NEW'],
    speed: '快速',
    memberSave: '开通会员省 40%',
    resolutions: '480P / 720P / 1080P',
    durations: '2~30S',
    eta: '~115s',
  },
  {
    name: 'Kling 4.0',
    badges: ['NEW'],
    memberSave: '开通会员省 40%',
    resolutions: '720P / 1080P',
    durations: '3~30S',
    eta: '~157s',
  },
  {
    name: 'PixVerse V6 Max',
    badges: ['NEW'],
    pricing: '按实际 Token 结算',
    resolutions: '360P',
    durations: '1~15S',
    eta: '~157s',
  },
  {
    name: 'Muse Video',
    badges: ['NEW'],
    memberSave: '开通会员省 40%',
    resolutions: '720P',
    durations: '10S',
    eta: '~108s',
  },
  {
    name: 'Gemini Omni 1.2 Flash',
    badges: ['NEW', '4K'],
    memberSave: '开通会员省 10%',
    resolutions: '360P / 720P / 1080P / 4K',
    durations: '3~15S',
    eta: '~180s',
  },
  {
    name: 'Seedance 2.5 Flash',
    badges: ['NEW', '原生音频'],
    speed: '快速',
    pricing: '按实际 Token 结算',
    resolutions: '480P / 720P',
    durations: '4~30S',
    eta: '~210s',
  },
  {
    name: 'Fantas A1',
    badges: ['NEW'],
    memberSave: '开通会员省 10%',
    resolutions: '480P / 720P / 1080P / 2K / 4K',
    durations: '4~30S',
    eta: '~247s',
  },
  {
    name: 'MAGI-2',
    badges: ['NEW', '原生音频'],
    memberSave: '开通会员省 10%',
    resolutions: '1080P',
    durations: '4~30S',
    eta: '~316s',
  },
  {
    name: 'Veo 3.1 Fast',
    badges: ['NEW', '4K'],
    memberSave: '开通会员省 10%',
    resolutions: '720P / 1080P / 4K',
    durations: '8S',
    eta: '~131s',
  },
  {
    name: 'Veo 3.1 Quality',
    badges: ['NEW', '4K'],
    memberSave: '开通会员省 10%',
    resolutions: '720P / 1080P / 4K',
    durations: '8S',
    eta: '~157s',
  },
  {
    name: 'Veo 3.1 Lite',
    badges: ['NEW', '4K'],
    memberSave: '开通会员省 10%',
    resolutions: '720P / 1080P / 4K',
    durations: '8S',
    eta: '~157s',
  },
  {
    name: 'HappyWan',
    badges: ['NEW', '原生音频'],
    memberSave: '开通会员省 10%',
    resolutions: '480P / 720P / 1080P',
    durations: '2~45S',
    eta: '~157s',
  },
];

/** 参数：清晰度 / 时长 / 比例 / 数量。 */
export const RESOLUTION_OPTIONS = ['480p', '720p'] as const;
export const RATIO_OPTIONS = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', '智能'] as const;
export const COUNT_OPTIONS = [1, 2, 3, 4] as const;
export const DURATION_MIN = 4;
export const DURATION_MAX = 15;

export interface WorkbenchParams {
  resolution: string;
  duration: number;
  ratio: string;
  count: number;
}

export const DEFAULT_PARAMS: WorkbenchParams = {
  resolution: '720p',
  duration: 5,
  ratio: '16:9',
  count: 1,
};

/** 运镜控制（摄影机控制）预设与选项。 */
export const CAMERA_PRESET_LIST = [
  {
    id: 'product',
    name: '产品广告',
    desc: '45° 斜侧 + 全景 + 24mm + f/4',
    values: { angle: '三分之二侧面', shot: '全景', focal: '24mm', aperture: 'f/4', movement: '缓慢推进' },
  },
  {
    id: 'detail',
    name: '细节特写',
    desc: '微距特写 + 85mm + f/2.8',
    values: { angle: '正面', shot: '微距', focal: '85mm', aperture: 'f/2.8', movement: '缓慢推进' },
  },
  {
    id: 'top',
    name: '俯拍构图',
    desc: '顶视俯拍 + 35mm + f/8',
    values: { angle: '俯拍', shot: '全景', focal: '35mm', aperture: 'f/8', movement: '固定镜头' },
  },
  {
    id: 'orbit',
    name: '电影环绕',
    desc: '低角度 + 50mm + 环绕',
    values: { angle: '低角度', shot: '中景', focal: '50mm', aperture: 'f/4', movement: '环绕' },
  },
] as const;

export type CameraPreset = (typeof CAMERA_PRESET_LIST)[number];

export const CAMERA_OPTIONS = {
  angle: ['自动', '正面', '三分之二侧面', '俯拍', '低角度'],
  shot: ['自动', '特写', '中景', '全景', '微距'],
  focal: ['自动', '18mm', '24mm', '35mm', '50mm', '85mm'],
  aperture: ['自动', 'f/1.8', 'f/2.8', 'f/4', 'f/8'],
  movement: ['自动', '缓慢推进', '环绕', '横移', '固定镜头'],
} as const;

export type CameraOptionKey = keyof typeof CAMERA_OPTIONS;

export interface CameraState {
  angle: string;
  shot: string;
  focal: string;
  aperture: string;
  movement: string;
  azimuth: number;
  pitch: number;
  bodyRotate: number;
}

export const DEFAULT_CAMERA: CameraState = {
  angle: '自动',
  shot: '自动',
  focal: '自动',
  aperture: '自动',
  movement: '自动',
  azimuth: 0,
  pitch: 0,
  bodyRotate: 0,
};

export const CAMERA_GROUP_LABELS: Record<CameraOptionKey, string> = {
  angle: '角度',
  shot: '景别',
  focal: '焦段',
  aperture: '光圈',
  movement: '运镜',
};

/** 右侧模板分类。 */
export const TEMPLATE_CATEGORIES = [
  '全部模板',
  '电商带货',
  '全能多图',
  '首尾帧',
  '首帧动画',
  '视频参考',
  '真人短剧',
  '动漫科幻',
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];
export const ALL_TEMPLATES: TemplateCategory = '全部模板';

/** 自定义分镜单镜头。 */
export interface StoryboardShot {
  id: string;
  seconds: number;
  text: string;
}

/** 本地模拟生成的创作记录（右侧「我的创作」展示）。 */
export interface CreationItem {
  id: string;
  cover: string;
  prompt: string;
  summary: string;
}
