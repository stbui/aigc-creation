/**
 * 创作表单的纯逻辑：默认值、必填校验、上传文件校验、积分换算。
 * 这里只做前端能负责的判断，不产生任何「已提交 / 已扣费」的状态。
 */

import {
  ACCEPTED_UPLOAD_TYPES,
  DEFAULT_BACKGROUND_SWATCH,
  DEFAULT_RATIO,
  MAX_UPLOAD_BYTES,
  STUDIO_COUNT_OPTIONS,
  STUDIO_MEMBER_UNIT_CREDITS,
  STUDIO_MODEL_OPTIONS,
  STUDIO_PHOTO_CONTROL_GROUPS,
  STUDIO_RESOLUTION_OPTIONS,
  STUDIO_UNIT_CREDITS,
} from './constants';
import type {
  StudioEvaluation,
  StudioField,
  StudioImage,
  StudioSection,
  StudioValue,
  StudioValues,
} from './types';

export function defaultValueOf(field: StudioField): StudioValue {
  switch (field.kind) {
    case 'upload':
      return [];
    case 'pills':
      return Object.prototype.hasOwnProperty.call(field, 'default')
        ? (field.default ?? '')
        : field.options[0]?.value ?? '';
    case 'multi-pills':
      return field.defaults ?? [];
    case 'text':
      return '';
    case 'ratio':
      return DEFAULT_RATIO;
    case 'photo-controls': {
      const controls: Record<string, string> = {};
      for (const group of STUDIO_PHOTO_CONTROL_GROUPS) {
        controls[group.name] = group.options[0]?.value ?? '';
      }
      return { ...controls, [field.preserveName]: 'false' };
    }
    case 'numbers': {
      const numbers: Record<string, string> = {};
      for (const item of field.items) numbers[item.name] = '';
      return numbers;
    }
    case 'swatch':
      return field.default ?? field.options[0]?.value ?? DEFAULT_BACKGROUND_SWATCH;
    case 'output':
      return {
        [field.countName]: field.defaultCount ?? STUDIO_COUNT_OPTIONS[0]?.value ?? '1',
        [field.modelName]: STUDIO_MODEL_OPTIONS[0]?.value ?? '',
        [field.resolutionName]: STUDIO_RESOLUTION_OPTIONS[0]?.value ?? '',
      };
    default:
      return null;
  }
}

export function createInitialValues(sections: StudioSection[]): StudioValues {
  const values: StudioValues = {};
  for (const section of sections) {
    for (const field of section.fields) values[field.name] = defaultValueOf(field);
  }
  return values;
}

/** 数值字段口径：最多 5 位整数。 */
export function isValidNumberText(value: string): boolean {
  return /^\d{1,5}$/.test(value);
}

export function imagesOfValue(value: StudioValue | undefined): StudioImage[] {
  return Array.isArray(value) ? (value as StudioImage[]) : [];
}

export function stringsOfValue(value: StudioValue | undefined): string[] {
  return Array.isArray(value) ? (value as string[]) : [];
}

export function recordOfValue(value: StudioValue | undefined): Record<string, string> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, string>)
    : {};
}

function fieldSatisfied(field: StudioField, value: StudioValue): boolean {
  switch (field.kind) {
    case 'upload':
      return imagesOfValue(value).length >= (field.min ?? 1);
    case 'pills':
    case 'swatch':
      return typeof value === 'string' && value.length > 0;
    case 'multi-pills':
      return stringsOfValue(value).length >= 1;
    case 'text':
      return typeof value === 'string' && value.trim().length > 0;
    case 'ratio':
      return typeof value === 'string' && value.length > 0;
    case 'numbers': {
      const record = recordOfValue(value);
      return field.items.every((item) => {
        const text = (record[item.name] ?? '').trim();
        return text === '' || isValidNumberText(text);
      });
    }
    case 'output': {
      const record = recordOfValue(value);
      return Object.values(record).every((item) => item.length > 0);
    }
    default:
      return true;
  }
}

function isRequired(field: StudioField): boolean {
  return Boolean('required' in field && field.required);
}

function labelOfField(field: StudioField, section: StudioSection): string {
  return 'label' in field && field.label ? field.label : section.title;
}

/**
 * 必填校验。数值组整体非必填，但填了就必须是 5 位以内数字，
 * 格式不合格与必填未填一起进 missing。
 */
export function evaluateStudioForm(
  sections: StudioSection[],
  values: StudioValues,
): StudioEvaluation {
  const missing: string[] = [];
  for (const section of sections) {
    for (const field of section.fields) {
      const value = values[field.name] ?? null;
      if (!isRequired(field) && field.kind !== 'numbers') continue;
      if (!fieldSatisfied(field, value)) missing.push(labelOfField(field, section));
    }
  }
  return { ok: missing.length === 0, missing };
}

export interface UploadCheckResult {
  accepted: File[];
  errors: string[];
}

export function validateUploadFiles(
  files: File[],
  options: { existing: number; max: number },
): UploadCheckResult {
  const accepted: File[] = [];
  const errors: string[] = [];
  let room = Math.max(0, options.max - options.existing);

  for (const file of files) {
    if (!ACCEPTED_UPLOAD_TYPES.includes(file.type)) {
      errors.push(file.name + '：仅支持 JPG / PNG / WebP');
      continue;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      errors.push(file.name + '：单张需 ≤10MB');
      continue;
    }
    if (room <= 0) {
      errors.push('最多 ' + options.max + ' 张，超出部分未加入');
      continue;
    }
    accepted.push(file);
    room -= 1;
  }

  return { accepted, errors };
}

/** 生成张数 × 单张积分；会员价仅用于按钮肩标展示。 */
export function creditsOf(
  count: string,
  unitCredits = STUDIO_UNIT_CREDITS,
  member = false,
): number {
  const quantity = Number.parseInt(count, 10);
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  return quantity * (member ? STUDIO_MEMBER_UNIT_CREDITS : unitCredits);
}

export function countOf(value: StudioValue): number {
  if (typeof value !== 'string') return 0;
  const quantity = Number.parseInt(value, 10);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
}

let imageSeed = 0;

/** 本地预览图：只在浏览器内生成 object URL，不上传、不产生素材记录。 */
export function toStudioImage(file: File): StudioImage {
  imageSeed += 1;
  const id = 'studio-' + Date.now() + '-' + imageSeed;
  return { id, url: URL.createObjectURL(file), name: file.name };
}

export function releaseStudioImages(images: StudioImage[]): void {
  for (const image of images) URL.revokeObjectURL(image.url);
}
