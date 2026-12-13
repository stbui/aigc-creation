/**
 * 提示词库的本地常量与表单草稿。
 */

import { z } from 'zod';
import type { PromptImage, PromptModality } from './types';

/** 本页缓存的键根。 */
export const PROMPTS_QUERY_KEY = 'admin-prompts';

/**
 * 默认排序，与后端 `buildPage(..., 'sortOrder:asc')` 同口径。
 *
 * 只有用户改了排序才写进地址栏；默认值不占 URL，分享链接不会多一个无用参数。
 */
export const DEFAULT_SORT = 'sortOrder:asc';

/** 可排序列，与后端 `SORTABLE_FIELDS` 对齐；地址栏里的其它值按默认排序处理。 */
export const SORTABLE_FIELDS = ['sortOrder', 'createdAt', 'updatedAt', 'title'] as const;

/** 与后端 `PROMPT_IMAGES_MAX` 一致；前端只是提前拦，后端仍会校验 */
export const PROMPT_IMAGES_MAX = 9;

export const MODALITY_LABEL: Record<PromptModality, string> = {
  image: '图片',
  video: '视频',
  text: '文本',
};

export const MODALITY_OPTIONS = Object.entries(MODALITY_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export const ENABLED_OPTIONS = [
  { value: 'true', label: '已启用' },
  { value: 'false', label: '已停用' },
];

export interface PromptDraft {
  /** 可留空 */
  title: string;
  category: string;
  content: string;
  negativePrompt: string;
  modality: PromptModality;
  /** 逗号分隔，提交前拆成数组 */
  tags: string;
  images: PromptImage[];
  sortOrder: string;
  enabled: boolean;
}

export const EMPTY_PROMPT_DRAFT: PromptDraft = {
  title: '',
  category: '',
  content: '',
  negativePrompt: '',
  modality: 'image',
  tags: '',
  images: [],
  sortOrder: '0',
  enabled: true,
};

/**
 * 提示词表单校验。正文必填，排序必须是整数；其余字段可留空或由后端兜底。
 * 标签串的拆分（中英文逗号 / 顿号）与配图引用裁剪仍在 `toPromptPayload`。
 */
export const promptFormSchema = z.object({
  title: z.string().max(60, '标题最多 60 个字符'),
  category: z.string().max(40, '分类最多 40 个字符'),
  content: z.string().trim().min(1, '请填写提示词内容').max(4000, '提示词内容最多 4000 个字符'),
  negativePrompt: z.string().max(2000, '反向提示词最多 2000 个字符'),
  modality: z.enum(['image', 'video', 'text']),
  tags: z.string(),
  images: z.array(
    z.object({
      ref: z.string(),
      assetId: z.string().optional(),
      name: z.string().optional(),
      previewUrl: z.string().optional(),
    }),
  ),
  sortOrder: z
    .string()
    .refine((value) => value.trim() === '' || Number.isInteger(Number(value)), '排序必须是整数'),
  enabled: z.boolean(),
});
