/**
 * 创作表单共用常量 —— 与 docs/003-009 里重复出现的同一组选项对齐。
 * 价格与会员折扣只做展示，最终以服务端报价与结算为准。
 */

import type { StudioOption, StudioSwatchOption } from './types';

export const STUDIO_RATIO_OPTIONS: StudioOption[] = [
  { value: 'auto', label: '自动比例' },
  { value: '1:1', label: '1:1' },
  { value: '2:3', label: '2:3' },
  { value: '3:2', label: '3:2' },
  { value: '3:4', label: '3:4' },
  { value: '4:3', label: '4:3' },
  { value: '4:5', label: '4:5' },
  { value: '5:4', label: '5:4' },
  { value: '9:16', label: '9:16' },
  { value: '16:9', label: '16:9' },
  { value: '1:2', label: '1:2' },
  { value: '2:1', label: '2:1' },
  { value: '21:9', label: '21:9' },
];

export const DEFAULT_RATIO = '1:1';

export interface StudioPhotoControlGroup {
  name: string;
  label: string;
  options: StudioOption[];
}

export const STUDIO_PHOTO_CONTROL_GROUPS: StudioPhotoControlGroup[] = [
  {
    name: 'camera-angle',
    label: '机位角度',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'eye-level', label: '平视' },
      { value: 'slight-high', label: '略俯拍' },
      { value: 'top', label: '正俯拍' },
      { value: 'low', label: '仰拍' },
      { value: 'low-closeup', label: '低角度特写' },
      { value: 'side', label: '侧拍' },
      { value: 'three-quarter', label: '四分之三侧' },
      { value: 'over-shoulder', label: '过肩视觉' },
      { value: 'back', label: '背面' },
    ],
  },
  {
    name: 'camera-shot',
    label: '景别',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'wide', label: '远景' },
      { value: 'full', label: '全身' },
      { value: 'three-quarter', label: '七分身' },
      { value: 'half', label: '半身' },
      { value: 'closeup', label: '特写' },
    ],
  },
  {
    name: 'camera-light',
    label: '布光',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'soft', label: '柔光顺光' },
      { value: 'back', label: '逆光' },
      { value: 'side-back', label: '侧逆光' },
      { value: 'side', label: '侧光' },
      { value: 'window', label: '自然窗光' },
      { value: 'dusk', label: '黄昏暖光' },
      { value: 'studio', label: '棚拍均匀光' },
      { value: 'hard', label: '硬光高对比' },
    ],
  },
  {
    name: 'camera-lens',
    label: '镜头',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'standard', label: '标准机位' },
      { value: 'tele', label: '长焦压缩' },
      { value: 'wide', label: '广角透视' },
      { value: 'macro', label: '微距镜头' },
    ],
  },
  {
    name: 'camera-dof',
    label: '景深',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'deep', label: '全景清晰' },
      { value: 'natural', label: '自然景深' },
      { value: 'shallow', label: '浅景深虚化' },
    ],
  },
  {
    name: 'camera-background',
    label: '背景',
    options: [
      { value: 'inherit', label: '沿用主图' },
      { value: 'reference', label: '跟参考图' },
      { value: 'keep', label: '保持原背景' },
      { value: 'studio', label: '纯色影棚' },
      { value: 'indoor', label: '真实室内' },
      { value: 'street', label: '城市街景' },
      { value: 'outdoor', label: '自然户外' },
      { value: 'blur', label: '背景柔焦' },
    ],
  },
];

export const PHOTO_PRESERVE_LABEL = '人物 / 商品结构保真';

export const PHOTO_PRESERVE_HELP =
  '减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变。';

export const STUDIO_COUNT_OPTIONS: StudioOption[] = [
  { value: '1', label: '1 张' },
  { value: '2', label: '2 张' },
  { value: '3', label: '3 张' },
  { value: '4', label: '4 张' },
  { value: '5', label: '5 张' },
  { value: '6', label: '6 张' },
];

export const STUDIO_MODEL_OPTIONS: StudioOption[] = [
  { value: 'fantas-v2', label: 'Fantas V2', badge: '低峰 9 折 · 仅会员' },
];

export const STUDIO_RESOLUTION_OPTIONS: StudioOption[] = [{ value: '1k', label: '1K' }];

export const STUDIO_UNIT_CREDITS = 11;

export const STUDIO_MEMBER_UNIT_CREDITS = 9;

export const STUDIO_UPLOAD_HINT = 'JPG / PNG / WebP，单张 ≤10MB，合计最多 6 张';

export const STUDIO_PENDING_NOTICE = '后端能力尚未接入，本页暂不可提交';

export const STUDIO_BACK_LABEL = '图片创作';

export const STUDIO_BACK_TO = '/workbench';

export const STUDIO_BACKGROUND_SWATCHES: StudioSwatchOption[] = [
  { value: 'white', label: '纯白', hex: '#FFFFFF' },
  { value: 'light-gray', label: '浅灰', hex: '#E6E6E6' },
  { value: 'warm-beige', label: '暖米', hex: '#EFE6D9' },
  { value: 'cream', label: '奶油', hex: '#F7F1E3' },
  { value: 'light-pink', label: '浅粉', hex: '#F6E4E6' },
  { value: 'mist-blue', label: '雾蓝', hex: '#DFE6EC' },
  { value: 'oat', label: '燕麦', hex: '#E3DACB' },
  { value: 'dark-gray', label: '深灰', hex: '#5A5A5A' },
];

export const DEFAULT_BACKGROUND_SWATCH = 'light-gray';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
