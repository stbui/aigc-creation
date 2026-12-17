/** AI 万能改图表单配置：字段、选项与文案来自源站只读表单观察；本页只做本地配置校验与展示。 */

import type { ProModelKey, ProRatio, ProResolution } from './pro-styles';

export const AI_EDIT_TITLE = 'AI 万能改图';
export const AI_EDIT_MAX_IMAGES = 10;
export const AI_EDIT_BRIEF_MAX_LENGTH = 500;

export const AI_EDIT_HELP =
  '上传图片，用一句话描述修改需求（换背景 / 改颜色 / 换风格 / 去杂物等），AI 一键精准改图。单指令、描述精准，效果更佳。';

export interface AiEditQuickPlay {
  id: string;
  label: string;
  prompt: string;
}

/** 快捷玩法标签，顺序与源站一致；点击后填入对应单指令。 */
export const AI_EDIT_QUICK_PLAYS: AiEditQuickPlay[] = [
  { id: 'background', label: '换背景', prompt: '把图片背景换成简洁的背景，保持商品主体完整不变' },
  { id: 'color', label: '改颜色', prompt: '把商品颜色调整为新的颜色，保持材质、光影和结构不变' },
  { id: 'style', label: '换风格', prompt: '把图片转换为新的视觉风格，保持商品主体与构图不变' },
  { id: 'clean', label: '去杂物', prompt: '去掉画面中的杂物与多余元素，保留商品主体' },
  { id: 'clarity', label: '变清晰', prompt: '提升图片清晰度与细节，保持画面内容与构图不变' },
  { id: 'compose', label: '合成（2+）', prompt: '把上传的多张图片自然合成到同一画面，保持各主体完整' },
  { id: 'replace', label: '替换（2+）', prompt: '用参考图替换原图中的指定对象，保持其余内容与光影一致' },
  { id: 'outfit', label: '换装（2+）', prompt: '参考搭配图为人物更换服装，保持人物身份、姿势与背景不变' },
  { id: 'face', label: '换脸（2+）', prompt: '把参考图的人脸替换到原图人物上，保持身体、服装与背景不变' },
  { id: 'scene', label: '放场景（2+）', prompt: '把商品自然放入参考场景，保持商品结构与光影合理' },
  { id: 'imitate', label: '仿风格（2+）', prompt: '参考风格图重新绘制原图，保持商品主体与内容不变' },
];

/** 源站只读静态资源：仅引用图片 URL，不下载、不入库（与 profile-photo 的 PRO_SAMPLES 同口径）。 */
const AI_EDIT_ASSET_BASE = 'https://img-oss.kkfapiao.com/pdftools/design/assets/ai-edit';

/** 右侧主视觉：源站「原图 → 去杂物成片」拼合图。 */
export const AI_EDIT_HERO_IMAGE = 'https://img-oss.kkfapiao.com/pdftools/design/assets/image-hub/ai-edit.webp';

/** 指令案例：目标站为 4 张 Before/After 拼合图（图内自带对照），点击「用此指令」填入 textarea。 */
export const AI_EDIT_INSTRUCTION_EXAMPLES = [
  { id: 'bag-blue', prompt: '把包包改为蓝色', image: `${AI_EDIT_ASSET_BASE}/example1.webp` },
  { id: 'comic', prompt: '把图片风格变为漫画风', image: `${AI_EDIT_ASSET_BASE}/example2.webp` },
  { id: 'clarity', prompt: '把图片变清晰', image: `${AI_EDIT_ASSET_BASE}/example3.webp` },
  { id: 'beach', prompt: '把背景改为海滩', image: `${AI_EDIT_ASSET_BASE}/example4.webp` },
];

export const AI_EDIT_UPLOAD_TIPS = [
  '请上传清晰且能够尽量展示商品全貌的图片',
  '建议上传多角度商品图，以获得更理想的结果',
  '支持 JPG / PNG / WebP，不支持 GIF；单张 ≤10MB、≤36MP（分辨率 <4096×4096）',
];

export const AI_EDIT_BRIEF_PLACEHOLDER =
  '请填写修改指令，例如：把背景换成海边，把女生的衣服换成红色，把图片换成卡通风格，把场景换成夜景 等';

export const AI_EDIT_CASE_TIP = '使用建议：每次编辑使用单指令会更好，局部编辑时指令描述尽量精准';

export const AI_EDIT_MODEL_TIP =
  '模型2.0 对应 gpt-image-2，1K/2K/4K 为 3/4/5 点；模型2.5 对应 gpt-image-2.5，1K/2K/4K 为 4/5/6 点。';

export const AI_EDIT_RESOLUTION_TIP =
  '不同分辨率的成本和出图速度不同：分辨率越高，画质越好，但速度也会慢一些。若 4K 接口不稳定导致制作失败，系统会自动降到 2K 分辨率重新制作，并把多扣的点数退回您的账户，请您知晓！';

/** 推荐示例：源站 6 张商品图，仅引用 URL（与 profile-photo 的 PRO_SAMPLES 同口径）。 */
const AI_EDIT_SAMPLE_SLUGS = ['top', 'dress', 'jacket', 'hat', 'bag', 'necklace'] as const;
export const AI_EDIT_SAMPLES = AI_EDIT_SAMPLE_SLUGS.map((slug, index) => ({
  id: `ai-edit-sample-${slug}`,
  name: `推荐示例 ${index + 1}`,
  url: `https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-${slug}-1.png`,
}));

export const AI_EDIT_DEFAULT_ASPECT: ProRatio = '1:1';
export const AI_EDIT_DEFAULT_QUANTITY = 1;
export const AI_EDIT_DEFAULT_MODEL: ProModelKey = 'm2';
export const AI_EDIT_DEFAULT_RESOLUTION: ProResolution = '1K';

/** 比例图示的占位矩形尺寸，与 profile-photo 工作台一致。 */
export const AI_EDIT_RATIO_BOX: Record<ProRatio, [number, number]> = {
  '1:1': [16, 16],
  '2:3': [12, 18],
  '3:2': [18, 12],
  '3:4': [12, 16],
  '4:3': [16, 12],
  '4:5': [12, 15],
  '5:4': [15, 12],
  '9:16': [10, 18],
  '16:9': [18, 10],
  '1:2': [10, 20],
  '2:1': [20, 10],
  '21:9': [21, 9],
};
