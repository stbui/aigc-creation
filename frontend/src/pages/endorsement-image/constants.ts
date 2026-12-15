import type { ParamOption } from '../../types/api';

export const CAPABILITY = 'endorsement_image';
export const MAX_PRODUCT_IMAGES = 6;
export const MAX_PERSON_REFERENCE_IMAGES = 1;
export const DETAILS_MAX_LENGTH = 500;
export const CAPTION_MAX_LENGTH = 200;
export const MAX_QUANTITY = 4;

export const PRODUCT_TYPE_OPTIONS: ParamOption[] = [
  { value: 'smart', label: '智能识别' },
  { value: 'fashion', label: '服饰鞋包' },
  { value: 'beauty', label: '美妆个护' },
  { value: 'electronics', label: '数码电器' },
  { value: 'home', label: '家居日用' },
  { value: 'food', label: '食品饮料' },
  { value: 'accessory', label: '饰品配件' },
  { value: 'other', label: '其他商品' },
];

export const INTERACTION_OPTIONS: ParamOption[] = [
  { value: 'using', label: '使用中' },
  { value: 'holding', label: '手持展示' },
  { value: 'wearing', label: '穿戴上身' },
  { value: 'tasting', label: '品尝体验' },
  { value: 'presenting', label: '注视展示' },
];

export const PERSONA_OPTIONS: ParamOption[] = [
  { value: 'authentic', label: '真实素人' },
  { value: 'creator', label: '达人气质' },
  { value: 'professional', label: '专业形象' },
  { value: 'editorial', label: '生活杂志' },
];

export const SCENE_OPTIONS: ParamOption[] = [
  { value: 'home', label: '居家' },
  { value: 'outdoor', label: '户外' },
  { value: 'cafe', label: '咖啡馆' },
  { value: 'office', label: '办公' },
  { value: 'studio', label: '干净棚拍' },
  { value: 'street', label: '街拍' },
];

export const LAYOUT_OPTIONS: ParamOption[] = [
  { value: 'full', label: '人物全貌' },
  { value: 'center', label: '产品居中' },
  { value: 'closeup', label: '使用特写' },
];

export const ETHNICITY_OPTIONS: ParamOption[] = [
  { value: 'asian', label: '亚洲' },
  { value: 'western', label: '欧美' },
  { value: 'black', label: '黑人' },
  { value: 'mixed', label: '混合' },
];

export const GENDER_OPTIONS: ParamOption[] = [
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
  { value: 'neutral', label: '中性' },
];

export const AGE_OPTIONS: ParamOption[] = [
  { value: 'youth', label: '青年' },
  { value: 'adult', label: '成年' },
  { value: 'mature', label: '成熟' },
  { value: 'teen', label: '少年感' },
];

export const FOCUS_OPTIONS: ParamOption[] = [
  { value: 'product', label: '产品突出' },
  { value: 'person', label: '人物突出' },
  { value: 'balanced', label: '人货均衡' },
];

export const MARKET_OPTIONS: ParamOption[] = [
  { value: 'mainland', label: '大陆' },
  { value: 'overseas', label: '海外' },
  { value: 'southeast_asia', label: '东南亚' },
  { value: 'global', label: '全球' },
];

export const RATIO_OPTIONS: ParamOption[] = [
  { value: '1:1', label: '1:1' },
  { value: '3:4', label: '3:4' },
  { value: '4:5', label: '4:5' },
  { value: '9:16', label: '9:16' },
];

export const QUALITY_OPTIONS: ParamOption[] = [
  { value: '1k', label: '1K' },
  { value: '2k', label: '2K' },
  { value: '4k', label: '4K' },
];

export const optionLabel = (options: readonly ParamOption[], value: string) =>
  options.find((option) => String(option.value) === value)?.label ?? value;
