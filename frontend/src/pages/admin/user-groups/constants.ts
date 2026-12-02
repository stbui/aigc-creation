/**
 * 用户分组的徽标选项与表单草稿结构。
 *
 * 倍率入库为万分比（`ratioBasisPoints`），表单里是百分比（100 = 原价）；
 * 汇率入库为微积分，表单里是普通积分 —— 换算只在 `utils.ts` 的
 * `toGroupPayload` / `toDraft` 一处发生。
 */

import { z } from 'zod';

export const BADGE_STYLE_OPTIONS = [
  { value: 'none', label: '无徽标' },
  { value: 'vip', label: 'VIP' },
  { value: 'svip', label: 'SVIP' },
];

export const BADGE_STYLE_LABELS: Record<string, string> = {
  none: '无',
  vip: 'VIP',
  svip: 'SVIP',
};

export interface OverrideDraft {
  modelKey: string;
  ratioPercent: string;
  pointsPerUsd: string;
  pointsPerCny: string;
}

export interface GroupDraft {
  code: string;
  name: string;
  description: string;
  badgeLabel: string;
  badgeStyle: string;
  sortOrder: string;
  ratioPercent: string;
  pointsPerUsd: string;
  pointsPerCny: string;
  allChannels: boolean;
  channelIds: string[];
  overrides: OverrideDraft[];
}

export const EMPTY_DRAFT: GroupDraft = {
  code: '',
  name: '',
  description: '',
  badgeLabel: '',
  badgeStyle: 'none',
  sortOrder: '0',
  ratioPercent: '100',
  pointsPerUsd: '1',
  pointsPerCny: '0.14',
  allChannels: true,
  channelIds: [],
  overrides: [],
};

const percentText = z.string().refine((value) => {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isFinite(parsed) && parsed > 0 && parsed <= 100;
}, '倍率必须是 0–100 之间的百分比（100 = 原价）');

const creditsText = z
  .string()
  .refine(
    (value) => /^\d+(\.\d{1,6})?$/.test(value.trim()) || value.trim() === '',
    '点数汇率必须是「积分」数字，最多 6 位小数',
  );

const overrideDraftSchema = z.object({
  modelKey: z.string().trim().min(1, '覆盖项的模型编码不能为空'),
  ratioPercent: percentText,
  pointsPerUsd: creditsText,
  pointsPerCny: creditsText,
});

/**
 * 分组表单校验。`code` 创建后不可改（会员套餐按编码映射分组），但编辑态仍
 * 参与校验，防止存量脏值被静默写回；真正禁止改码的是后端与抽屉的禁用态。
 */
export const groupFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9][a-z0-9_-]{0,39}$/,
        '分组编码只能使用小写字母、数字、下划线或连字符，最多 40 位',
      ),
    name: z.string().trim().min(1, '请填写分组名称').max(40, '分组名称最多 40 个字符'),
    description: z.string().max(200, '分组描述最多 200 个字符'),
    badgeLabel: z.string().max(16, '徽标文字最多 16 个字符'),
    badgeStyle: z.enum(['none', 'vip', 'svip']),
    sortOrder: z
      .string()
      .refine(
        (value) => value.trim() === '' || Number.isInteger(Number(value)),
        '排序值必须是整数',
      ),
    ratioPercent: percentText,
    pointsPerUsd: creditsText,
    pointsPerCny: creditsText,
    allChannels: z.boolean(),
    channelIds: z.array(z.string()),
    overrides: z.array(overrideDraftSchema),
  })
  .superRefine((draft, ctx) => {
    if (!draft.allChannels && draft.channelIds.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['channelIds'],
        message: '取消「全部渠道可见」后至少要勾选一条渠道',
      });
    }
  });
