import type { ParamOption, ParamOptionMeta, PlatformDetailMeta } from '../capability-plugin.type';

/**
 * 跨能力复用的参数选项集 (2026-10-20 抽离)。
 *
 * 为什么独立成文件而不是每个能力文件各写一份: 平台/语言/比例这几组选项
 * 被 5~6 项能力共用 (主图、详情图、爆款复刻都带「平台 + 语言」),
 * 各写一份必然漂移 —— 线上实拍的平台清单是 9 项, 少一项就会让某个页面的
 * 下拉与线上实拍对不上, 而这种差异极难在 review 时看出来。
 *
 * 取值来源均为线上实拍实拍 (见各常量注释), 与上游一一对应, 不得擅自增删。
 */

/**
 * 平台清单与线上实拍 product-kit 一致 (9 项, value 与线上实拍 data 属性相同)。
 *
 * `meta` 是平台主图规格（2026-11 复核各平台商家后台的公开建议值）：
 *   - 前端据此在切换平台时带出默认比例 / 画质（用户手动改过则不再覆盖）；
 *   - 后端据此在提示词里补一句平台规格，避免「选了京东却按 9:16 出图」。
 *
 * 这里只表达**建议值与常规规格**，不是平台审核口径；规则变化时改这一处，
 * 不要再在前端/提示词里各写一份。minPx 用于展示，不参与选路。
 */
const PLATFORM_ROWS: Array<{
  value: string;
  label: string;
  ratio: string;
  size: string;
  minPx: number;
  spec: string;
  detail: { size: string; widthPx: number; spec: string };
}> = [
  {
    value: 'taobao',
    label: '淘宝',
    ratio: '1:1',
    size: '1k',
    minPx: 800,
    spec: '主图常规 1:1、边长 ≥800px',
    detail: { size: '1k', widthPx: 750, spec: '详情长图建议宽度 750px' },
  },
  {
    value: 'jd',
    label: '京东',
    ratio: '1:1',
    size: '1k',
    minPx: 800,
    spec: '主图常规 1:1、边长 ≥800px',
    detail: { size: '1k', widthPx: 750, spec: '详情长图建议宽度 750px' },
  },
  {
    value: 'douyin',
    label: '抖音',
    ratio: '1:1',
    size: '1k',
    minPx: 600,
    spec: '商品主图常规 1:1、边长 ≥600px',
    detail: { size: '1k', widthPx: 750, spec: '详情长图建议宽度 750px' },
  },
  {
    value: 'pdd',
    label: '拼多多',
    ratio: '1:1',
    size: '1k',
    minPx: 480,
    spec: '主图常规 1:1、边长 ≥480px',
    detail: { size: '1k', widthPx: 750, spec: '详情长图建议宽度 750px' },
  },
  {
    value: 'xiaohongshu',
    label: '小红书',
    ratio: '3:4',
    size: '1k',
    minPx: 1080,
    spec: '竖版封面常规 3:4、建议 1080×1440',
    detail: { size: '1k', widthPx: 1080, spec: '详情长图建议宽度 1080px' },
  },
  {
    value: 'amazon',
    label: 'Amazon',
    ratio: '1:1',
    size: '2k',
    minPx: 1600,
    spec: '主图常规 1:1、最短边 ≥1600px',
    detail: { size: '2k', widthPx: 1000, spec: '详情图建议宽度 ≥1000px' },
  },
  {
    value: 'tiktok-shop',
    label: 'TikTok',
    ratio: '1:1',
    size: '1k',
    minPx: 800,
    spec: '商品主图常规 1:1、边长 ≥800px',
    detail: { size: '1k', widthPx: 1080, spec: '详情长图建议宽度 1080px' },
  },
  {
    value: 'shopify',
    label: 'Shopify',
    ratio: '1:1',
    size: '2k',
    minPx: 2048,
    spec: '主图常规 1:1、建议 2048×2048',
    detail: { size: '2k', widthPx: 2048, spec: '详情图建议宽度 2048px' },
  },
  {
    value: 'temu',
    label: 'Temu',
    ratio: '1:1',
    size: '1k',
    minPx: 800,
    spec: '主图常规 1:1、边长 ≥800px',
    detail: { size: '1k', widthPx: 750, spec: '详情长图建议宽度 750px' },
  },
];

export const PLATFORMS: ParamOption[] = PLATFORM_ROWS.map(({ value, label, ...spec }) => ({
  value,
  label,
  meta: spec,
}));

/**
 * 输出语言 (线上实拍「语言」下拉 10 项)
 *
 * 该参数会进入模型提示词，并原样记录在任务参数中。
 */
export const LANGUAGES: ParamOption[] = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
  { value: 'ru-RU', label: 'Русский' },
  { value: 'es-ES', label: 'Español' },
  { value: 'de-DE', label: 'Deutsch' },
  { value: 'ja-JP', label: '日本語' },
  { value: 'ko-KR', label: '한국어' },
  { value: 'pt-PT', label: 'Português' },
  { value: 'id-ID', label: 'Bahasa Indonesia' },
  { value: 'th-TH', label: 'ไทย' },
];

/** 画面比例 (线上实拍高级设置 8 项) */
export const RATIOS: ParamOption[] = [
  { value: '1:1', label: '1:1' },
  { value: '4:3', label: '4:3' },
  { value: '3:4', label: '3:4' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '2:3', label: '2:3' },
  { value: '3:2', label: '3:2' },
  { value: '21:9', label: '21:9' },
];

/** 详情模块图的常用比例；平台只约束成品宽度，不替用户决定画面比例。 */
export const DETAIL_RATIOS: ParamOption[] = [
  { value: '3:4', label: '3:4' },
  { value: '4:5', label: '4:5' },
  { value: '1:1', label: '1:1' },
  { value: '9:16', label: '9:16' },
];

/**
 * 修图系工具的比例选项: 线上实拍这些页面高级设置默认「原比例」(保持输入图尺寸),
 * 复刻时把「原比例」作为首项与默认值, 其余 8 项与生图工具一致。
 */
export const RATIOS_WITH_ORIGINAL: ParamOption[] = [
  { value: 'original', label: '原比例' },
  ...RATIOS,
];

/** 抠图/换色的背景色板 (线上实拍 background-color-options 实拍: 色值与 aria-label 一致) */
export const BG_COLOR_OPTIONS: ParamOption[] = [
  { value: 'transparent', label: '透明底' },
  { value: '#FFFFFF', label: '白色' },
  { value: '#82CEF3', label: '浅蓝' },
  { value: '#3988E9', label: '蓝色' },
  { value: '#FF0B22', label: '红色' },
  { value: '#A8001B', label: '深红' },
  { value: 'custom', label: '自定义颜色' },
];

/**
 * 抠图页的「语义色名」色板 (2026-10-25 对齐线上实拍 createBackgroundRemoval)。
 *
 * 线上实拍提交的是 `selectedColor: transparent|white|light-blue|...|custom`，
 * 而不是直接提交 HEX；具体色值由服务端解析。保留上面的 BG_COLOR_OPTIONS
 * 给 SKU/换色等旧能力使用，避免一次改动把既有契约连带改掉。
 */
export const MATTING_COLOR_OPTIONS: ParamOption[] = [
  { value: 'transparent', label: '透明底' },
  { value: 'white', label: '白色' },
  { value: 'light-blue', label: '浅蓝' },
  { value: 'blue', label: '蓝色' },
  { value: 'red', label: '红色' },
  { value: 'dark-red', label: '深红' },
  { value: 'custom', label: '自定义颜色' },
];

/** 智能扩图「原图位置」九宫格 (线上实拍 smart-expand-position-grid 实拍, 默认 center) */
export const EXPAND_POSITIONS: ParamOption[] = [
  { value: 'top-left', label: '左上' },
  { value: 'top', label: '上' },
  { value: 'top-right', label: '右上' },
  { value: 'left', label: '左' },
  { value: 'center', label: '中' },
  { value: 'right', label: '右' },
  { value: 'bottom-left', label: '左下' },
  { value: 'bottom', label: '下' },
  { value: 'bottom-right', label: '右下' },
];

/** 产品精修 6 种模式 (线上实拍 retouch-mode-options 实拍, 默认综合精修) */
export const RETOUCH_MODES: ParamOption[] = [
  { value: 'comprehensive', label: '综合精修' },
  { value: 'texture', label: '质感增强' },
  { value: 'blemish', label: '瑕疵修复' },
  { value: 'color', label: '色彩校正' },
  { value: 'clarity', label: '提升清晰度' },
  { value: 'material', label: '材质强化' },
];

/** 多图融合 15 个场景 (线上实拍场景网关实拍: 表面附着 7 + 空间摆放 8, 默认第一个) */
export const FUSION_SCENARIOS: ParamOption[] = [
  { value: 'print_pattern', label: '印花/图案' },
  { value: 'embroidery', label: '刺绣/绣花' },
  { value: 'texture', label: '纹理/材质' },
  { value: 'sticker', label: '贴纸/贴花' },
  { value: 'hot_stamping', label: '烫金/烫印' },
  { value: 'carving', label: '雕刻/蚀刻' },
  { value: 'painting', label: '彩绘/涂装' },
  { value: 'table_display', label: '桌面陈列' },
  { value: 'wearing', label: '穿搭/佩戴' },
  { value: 'scene_match', label: '场景搭配' },
  { value: 'handheld', label: '手持展示' },
  { value: 'combo_set', label: '组合套装' },
  { value: 'food_plating', label: '食品摆盘' },
  { value: 'storage_display', label: '收纳展示' },
  { value: 'shelf_display', label: '货架陈列' },
];

/** 多图融合「变体张数」 (线上实拍输出参数按钮 4/3/2/1, 默认 4) */
export const FUSION_VARIANT_COUNTS: ParamOption[] = [
  { value: '4', label: '4 张' },
  { value: '3', label: '3 张' },
  { value: '2', label: '2 张' },
  { value: '1', label: '1 张' },
];

/** 主图变体: 对应线上实拍「自定义配置」的四类计数, 每类一次生成一张 */
export const MAIN_IMAGE_VARIANTS: ParamOption[] = [
  { value: 'white_background', label: '白底图' },
  { value: 'scene', label: '场景图' },
  { value: 'selling_point', label: '卖点图' },
  { value: 'other', label: '其他图' },
];

/**
 * 详情页模块 (线上实拍 product-detail「包含模块」多选 16 项, 默认勾选前 6 项, 上限 10)。
 * value 为英文键: 界面显示中文标签, 发送给模型的参数使用稳定英文键。
 */
export const DETAIL_SECTIONS: ParamOption[] = [
  { value: 'hero', label: '首屏主视觉' },
  { value: 'selling_points', label: '核心卖点图' },
  { value: 'usage_scene', label: '使用场景图' },
  { value: 'multi_angle', label: '多角度图' },
  { value: 'scene_atmosphere', label: '场景氛围图' },
  { value: 'product_detail', label: '商品细节图' },
  { value: 'brand_story', label: '品牌故事图' },
  { value: 'size_spec', label: '尺寸/容量/尺码图' },
  { value: 'effect_compare', label: '效果对比图' },
  { value: 'spec_table', label: '详细规格/参数表' },
  { value: 'craft_process', label: '工艺制作图' },
  { value: 'accessories', label: '配件/随箱物品图' },
  { value: 'series_display', label: '系列展示图' },
  { value: 'ingredients', label: '商品成分图' },
  { value: 'after_sale', label: '售后保障图' },
  { value: 'usage_tips', label: '使用建议图' },
];

export const DETAIL_SECTION_DEFAULTS: string[] = DETAIL_SECTIONS.slice(0, 6).map((s) =>
  String(s.value),
);

/** 一次提交最多产出的详情模块数（与页面「已选 N/10」一致） */
export const MAX_DETAIL_SECTIONS = 10;

/**
 * 解析「包含模块」参数: 逗号分隔字符串 → 合法键数组。
 * 保序去重、过滤未知键、上限 10 (与线上实拍「已选 N/10」一致), 空值回落默认 6 项。
 */
export function parseDetailSections(raw: unknown): string[] {
  const valid = new Set(DETAIL_SECTIONS.map((s) => String(s.value)));
  const list = String(raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => valid.has(s));
  const out = [...new Set(list)];
  return out.length > 0 ? out.slice(0, MAX_DETAIL_SECTIONS) : [...DETAIL_SECTION_DEFAULTS];
}

/**
 * 画质枚举 (线上实拍高级设置 1K/2K/4K)。
 *
 * 2026-10-22 起 4K 由后端声明 —— 原先只声明 1K/2K, 前端再按运行时补一档,
 * 结果是「后端不认的档位靠前端兜」: 直接调接口传 `size=4k` 会被 sanitizeParams
 * 静默回落成默认值, 而界面上那一档看起来是可用的。
 *
 * 三档都依赖模型通道的实际能力:
 *   - 1K / 2K: 绝大多数图像模型可兑现
 *   - 4K: 仅声明支持的模型可兑现；未接入时前端禁用该档，不谎报 4096
 * 前端据 `runtime.remoteAvailable` 决定 4K 可否选中 (见 `lib/optionSets.ts`)。
 */
export const QUALITY_OPTIONS: ParamOption[] = [
  { value: '1k', label: '1K (1024px)' },
  { value: '2k', label: '2K (2048px)' },
  { value: '4k', label: '4K (4096px)' },
];

// ───────────────── 提示词公用片段 ─────────────────

/**
 * 提示词公用片段构造器。
 *
 * 抽出来是因为比例/规格/商品主体这三段在 15 项能力的提示词里重复出现十几次,
 * 写法必须完全一致 —— 否则同一句式在主图里是「画面比例 1:1」、在详情图里
 * 变成「比例 1:1」, 模型对两种表述的响应权重不同, 复刻的 1:1 行为会漂。
 */
export const ratioText = (r?: string): string => (r ? `，画面比例 ${r}` : '');
export const sizeText = (s?: string): string => (s ? `，输出规格 ${String(s).toUpperCase()}` : '');

/**
 * 枚举值 → 展示名。
 *
 * 参数里存的是稳定英文键（`taobao` / `zh-CN`），提示词里必须换成用户看到的
 * 展示名（`淘宝` / `English`）—— 把键直接拼进中文句子，模型容易把它当成
 * 无关 token，平台与语言的约束就形同虚设。
 *
 * 认不出的值原样返回，不吞信息：新增平台/语言却漏配 label 时，
 * 提示词里至少还能看到原值，而不是被悄悄丢掉。
 */
export function optionLabel(options: ParamOption[], value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  return options.find((o) => String(o.value) === raw)?.label ?? raw;
}

/** 平台枚举值 → 主图规格（未配置时返回 `undefined`，调用方按无规格处理） */
export function platformSpec(value: unknown): ParamOptionMeta | undefined {
  const raw = String(value ?? '').trim();
  if (!raw) return undefined;
  return PLATFORMS.find((o) => String(o.value) === raw)?.meta;
}

/** 平台枚举值 → 详情长图规格（详情页专用） */
export function platformDetailSpec(value: unknown): PlatformDetailMeta | undefined {
  return platformSpec(value)?.detail;
}

/** 投放平台 → 提示词片段（如 `，适配淘宝平台`） */
export const platformText = (platform: unknown): string => {
  const label = optionLabel(PLATFORMS, platform);
  return label ? `，适配${label}平台` : '';
};

/**
 * 投放平台 + 主图规格 → 提示词片段（如 `，适配京东平台（主图常规 1:1、边长 ≥800px）`）。
 *
 * 只给「单张商品图」类能力用（商品主图 / 爆款复刻）；详情长图用
 * `platformDetailSpecText`（宽度口径不同，不能套主图比例）。
 *
 * 参数里已显式选了与平台常规不一致的比例/更低画质时**不再补规格**：
 * 用户意图优先，避免同一句提示词里出现「画面比例 16:9 … 主图常规 1:1」。
 * 前端切换平台时会自动带出规格，正常点击路径两者是一致的。
 */
const SIZE_RANK: Record<string, number> = { '1k': 1, '1.5k': 2, '2k': 3, '4k': 4 };

export const platformSpecText = (p: Record<string, any>): string => {
  const label = optionLabel(PLATFORMS, p?.platform);
  if (!label) return '';
  const spec = platformSpec(p.platform);
  if (!spec?.spec) return `，适配${label}平台`;
  const ratio = String(p.ratio ?? '').trim();
  const size = String(p.size ?? '')
    .trim()
    .toLowerCase();
  const ratioOk = !ratio || !spec.ratio || ratio === spec.ratio;
  const sizeOk = !size || !spec.size || (SIZE_RANK[size] ?? 0) >= (SIZE_RANK[spec.size] ?? 0);
  return ratioOk && sizeOk ? `，适配${label}平台（${spec.spec}）` : `，适配${label}平台`;
};

/**
 * 投放平台 + 详情长图规格 → 提示词片段（如 `，适配淘宝平台（详情长图建议宽度 750px）`）。
 *
 * 与主图规格同一套收敛原则：用户显式选了低于平台建议的画质时不再补规格。
 * 平台只给出成品宽度；模型画面比例由独立的 ratio 参数决定。
 */
export const platformDetailSpecText = (p: Record<string, any>): string => {
  const label = optionLabel(PLATFORMS, p?.platform);
  if (!label) return '';
  const spec = platformDetailSpec(p.platform);
  if (!spec?.spec) return `，适配${label}平台`;
  const size = String(p.size ?? '')
    .trim()
    .toLowerCase();
  const sizeOk = !size || !spec.size || (SIZE_RANK[size] ?? 0) >= (SIZE_RANK[spec.size] ?? 0);
  return sizeOk ? `，适配${label}平台（${spec.spec}）` : `，适配${label}平台`;
};

/** 输出语言 → 提示词片段（如 `，画面内文字使用 English`） */
export const languageText = (language: unknown): string => {
  const label = optionLabel(LANGUAGES, language);
  return label ? `，画面内文字使用 ${label}` : '';
};

export const subjectText = (p: Record<string, any>): string => {
  const name = p.productName ? `商品「${p.productName}」` : '商品主体';
  const brand = p.brand ? `（品牌 ${p.brand}）` : '';
  return `${name}${brand}`;
};

/**
 * 参考图张数的自然表述。
 *
 * ⚠️ refCount 现在是**显式入参** (PromptBuilder 的第二个参数),
 * 不再靠往 params 里塞 `__refCount` 隐式传递 —— 后者会让业务参数
 * 与内部标记混在一起, 落库后难以区分哪个是用户填的。
 */
export function refCountText(refCount: number): string {
  return refCount > 0 ? `，并参考上传的 ${refCount} 张参考图` : '';
}
