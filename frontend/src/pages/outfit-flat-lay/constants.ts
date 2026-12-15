import type { ParamOption } from '../../types/api';

export const CAPABILITY = 'outfit_flat_lay';
export const PAGE_TITLE = '实拍转平铺';
export const MAX_IMAGES = 3;
export const NOTE_MAX_LENGTH = 500;
export const CAPTION_MAX_LENGTH = 200;

export const ITEM_OPTIONS: ParamOption[] = [
  { value: 'top', label: '上衣' },
  { value: 'bottom', label: '下装' },
  { value: 'dress', label: '连衣裙' },
  { value: 'outerwear', label: '外套' },
  { value: 'shoes', label: '鞋履' },
  { value: 'bag', label: '包袋' },
  { value: 'hat', label: '帽子' },
  { value: 'accessory', label: '配饰' },
  { value: 'socks', label: '袜品' },
  { value: 'custom', label: '自定义' },
];

export const DISPLAY_OPTIONS = [
  { value: 'flat_lay', label: '平铺俯拍' },
  { value: 'hanger', label: '衣架悬挂' },
  { value: 'mannequin', label: '隐形人台' },
];

export const ORIENTATION_OPTIONS = [
  { value: 'image', label: '以上传图为准' },
  { value: 'prompt', label: '按提示词为准' },
];

export const PRESENTATION_OPTIONS = [
  { value: 'studio', label: '棚拍平光' },
  { value: 'dimensional', label: '立体质感' },
  { value: 'snapshot', label: '立体拍摄' },
];

export const LIGHTING_OPTIONS = [
  { value: 'inherit', label: '沿用主图' },
  { value: 'soft', label: '柔光顺光' },
  { value: 'back', label: '逆光' },
  { value: 'side_back', label: '侧逆光' },
  { value: 'side', label: '侧光' },
  { value: 'window', label: '自然窗光' },
  { value: 'dusk', label: '黄昏暖光' },
  { value: 'studio', label: '棚拍均匀光' },
  { value: 'hard', label: '硬光高对比' },
];

export const OUTPUT_OPTIONS = [
  { value: 'items', label: '逐件单图', description: '每件单品单独一张，适合上架与 SKU' },
  { value: 'board', label: '搭配拼版', description: '所有单品排成一张 OOTD 平铺图' },
  { value: 'both', label: '两者都要', description: '逐件单图 + 一张拼版图' },
];

export const COMPLETION_OPTIONS = [
  { value: 'light', label: '轻度补全' },
  { value: 'standard', label: '标准补全' },
  { value: 'strong', label: '强力补全' },
];

export const BACKGROUND_OPTIONS = [
  { value: 'white', label: '纯白底' },
  { value: 'gray', label: '浅灰底' },
  { value: 'beige', label: '米色底' },
  { value: 'original', label: '原图色调' },
];

export const PRESERVE_OPTIONS = [
  { value: 'texture', label: '面料纹理' },
  { value: 'pattern', label: '印花图案' },
  { value: 'drape', label: '褶皱垂坠' },
  { value: 'hardware', label: '五金辅料' },
];

export const RATIO_OPTIONS = [
  { value: '1:1', label: '1:1' },
  { value: '3:4', label: '3:4' },
  { value: '4:5', label: '4:5' },
  { value: '9:16', label: '9:16' },
];

export const QUALITY_OPTIONS = [
  { value: '1k', label: '1K' },
  { value: '2k', label: '2K' },
  { value: '4k', label: '4K' },
];

export const ITEM_LABELS = Object.fromEntries(
  ITEM_OPTIONS.map((option) => [String(option.value), option.label]),
) as Record<string, string>;

export function outputCount(selectedItems: string[], outputMode: string): number {
  if (outputMode === 'board') return 1;
  if (outputMode === 'both') return selectedItems.length + 1;
  return selectedItems.length;
}
