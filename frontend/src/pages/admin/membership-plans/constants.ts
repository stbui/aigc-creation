/**
 * 会员套餐的表单草稿与校验。
 *
 * 金额与倍率在表单里都是字符串（避免每次输入做有损转换），换算只在 `toDraft`
 * （回填）与 `toPlanPayload`（提交）两处发生。三条约束落在 schema 里：
 * 1. 编码创建后不可改（订单与外部对账靠它认套餐）；
 * 2. `free` 套餐允许 0 天，其余可购买套餐周期必须大于 0；
 * 3. 改价 / 改权益 / 上下架必须填写原因（原因在状态动作里填，不在表单）。
 */

import { z } from 'zod';

export interface PlanDraft {
  code: string;
  name: string;
  description: string;
  priceYuan: string;
  durationDays: string;
  monthlyCredits: string;
  fastChannel: boolean;
  /** 0 = 不限 */
  maxConcurrent: string;
  /** 100 = 无折扣 */
  discountPercent: string;
  sortOrder: string;
  /**
   * 会员等级映射的用户分组编码；空串 = 落 `default` 分组。
   *
   * 分组决定该等级用户可见的渠道与价格倍率。不配则所有等级都落默认组，
   * 分组倍率与模型级覆盖形同虚设 —— 这是必须显式选的一项。
   */
  userGroupCode: string;
}

export const EMPTY_DRAFT: PlanDraft = {
  code: '',
  name: '',
  description: '',
  priceYuan: '',
  durationDays: '30',
  monthlyCredits: '0',
  fastChannel: true,
  maxConcurrent: '5',
  discountPercent: '100',
  sortOrder: '0',
  userGroupCode: '',
};

const moneyPattern = /^\d+(\.\d{1,2})?$/;

function isNonNegativeInt(text: string): boolean {
  const value = Number(text);
  return Number.isInteger(value) && value >= 0;
}

/**
 * 套餐表单校验。`creating` 决定编码是否必填，`editingCode` 是编辑前的编码
 * —— `free` 套餐允许周期 0 天。
 */
export function planFormSchema({
  creating,
  editingCode,
}: {
  creating: boolean;
  editingCode: string | null;
}) {
  return z
    .object({
      code: z.string(),
      name: z.string().trim().min(1, '请填写套餐名称').max(40, '套餐名称最多 40 个字符'),
      description: z.string().max(300, '套餐说明最多 300 个字符'),
      priceYuan: z.string(),
      durationDays: z.string(),
      monthlyCredits: z.string(),
      fastChannel: z.boolean(),
      maxConcurrent: z.string(),
      discountPercent: z.string(),
      sortOrder: z.string(),
      userGroupCode: z.string(),
    })
    .superRefine((draft, ctx) => {
      if (creating && !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(draft.code.trim())) {
        ctx.addIssue({
          code: 'custom',
          path: ['code'],
          message: '套餐编码只能是小写字母/数字/下划线/短横线，长度 2~40',
        });
      }

      if (!moneyPattern.test(draft.priceYuan.trim())) {
        ctx.addIssue({
          code: 'custom',
          path: ['priceYuan'],
          message: '价格格式不正确，请填两位小数，如 29.00',
        });
      }

      const durationDays = Number(draft.durationDays);
      if (!Number.isInteger(durationDays) || durationDays < 0) {
        ctx.addIssue({ code: 'custom', path: ['durationDays'], message: '周期必须是非负整数天' });
      } else if (editingCode !== 'free' && durationDays === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['durationDays'],
          message: '可购买的套餐周期必须大于 0 天',
        });
      }

      if (!isNonNegativeInt(draft.monthlyCredits)) {
        ctx.addIssue({
          code: 'custom',
          path: ['monthlyCredits'],
          message: '每月积分必须是非负整数',
        });
      }

      const maxConcurrent = Number(draft.maxConcurrent);
      if (!Number.isInteger(maxConcurrent) || maxConcurrent < 0 || maxConcurrent > 100) {
        ctx.addIssue({
          code: 'custom',
          path: ['maxConcurrent'],
          message: '并发上限必须是 0~100 的整数（0 表示不限）',
        });
      }

      const discountPercent = Number(draft.discountPercent);
      if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 100) {
        ctx.addIssue({
          code: 'custom',
          path: ['discountPercent'],
          message: '折扣必须是 1~100 的整数（100 表示无折扣）',
        });
      }

      if (draft.sortOrder.trim() !== '' && !isNonNegativeInt(draft.sortOrder)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sortOrder'],
          message: '排序必须是非负整数',
        });
      }
    });
}
