/**
 * 会员套餐的纯函数入口 —— 目录内文件的唯一纯函数来源。
 *
 * 三条约束的落点：
 * 1. 编码创建后不可改（订单与外部对账靠它认套餐）；
 * 2. `free` 套餐允许 0 天，其余可购买套餐周期必须大于 0；
 * 3. 改价 / 改权益 / 上下架必须填写原因。
 */

import type {
  AdminMembershipPlan,
  AdminMembershipPlanPayload,
  CreateAdminMembershipPlanPayload,
  UserGroupView,
} from './types';
import { formatYuanPlain } from '~/admin-ui/components/admin';
import type { PlanDraft } from './constants';

/** 分 → 元（统一实现在 admin-ui/lib/format.ts） */
export { formatNumber } from '~/admin-ui/components/admin';
export { cn } from '~/admin-ui/components/admin';
export const centsToYuan = formatYuanPlain;

/** 元 → 分。非法输入返回 null，由调用方拦截 */
export function yuanToCents(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

/** 万分比 → 折扣百分比。9500 → 95 */
export function bpsToPercent(bps: number): string {
  return String(Math.round(bps / 100));
}

/**
 * 用户分组下拉选项。
 *
 * 默认分组单独标注：留空即落默认组，运营需要一眼看出「不配」与「配了默认组」
 * 在界面上是同一件事，而不是两个选项。
 */
export function groupOptions(groups: UserGroupView[]): Array<{ value: string; label: string }> {
  return groups.map((group) => ({
    value: group.code,
    label: group.isDefault ? `${group.name}（默认）` : `${group.name}（${group.code}）`,
  }));
}

export function toDraft(plan: AdminMembershipPlan): PlanDraft {
  return {
    code: plan.code,
    name: plan.name,
    description: plan.description,
    priceYuan: centsToYuan(plan.priceCents),
    durationDays: String(plan.durationDays),
    monthlyCredits: String(plan.monthlyCredits),
    fastChannel: plan.perks.fastChannel,
    maxConcurrent: String(plan.perks.maxConcurrent),
    discountPercent: bpsToPercent(plan.perks.addonDiscountBps),
    sortOrder: String(plan.sortOrder),
    userGroupCode: plan.userGroupCode || '',
  };
}

/**
 * 删除预检：不可删时返回给运营的原因，可删时返回 null。
 *
 * `free` 由系统内置；有存量会员或订单的套餐承载历史权益，只能下架。
 * 后端仍会再校验一次，这里的价值是把「点了删除被拒」变成「当场知道该改下架」。
 */
export function deletionBlocker(plan: AdminMembershipPlan): string | null {
  if (plan.code === 'free') return 'free 套餐由系统内置，不能删除';
  const usage: string[] = [];
  if (plan.memberCount > 0) usage.push(`${plan.memberCount} 名会员`);
  if (plan.orderCount > 0) usage.push(`${plan.orderCount} 笔订单`);
  if (usage.length > 0) return `该套餐已有 ${usage.join('、')}，不能删除；请改为下架`;
  return null;
}

export type PlanPayloadResult =
  | {
      ok: true;
      create: CreateAdminMembershipPlanPayload;
      update: AdminMembershipPlanPayload;
    }
  | { ok: false; error: string };

/**
 * 表单 → 新建 / 更新两套 payload。校验已在 `planFormSchema` 完成，这里只做
 * 单位换算（元 → 分、百分比 → 万分比）。
 *
 * 新建默认下架：确认无误后再手动上架，避免半成品套餐立刻可售。
 */
export function toPlanPayload(draft: PlanDraft): Exclude<PlanPayloadResult, { ok: false }> {
  const update: AdminMembershipPlanPayload = {
    name: draft.name.trim(),
    description: draft.description.trim(),
    priceCents: Math.round(Number(draft.priceYuan) * 100),
    durationDays: Number(draft.durationDays),
    monthlyCredits: Number(draft.monthlyCredits),
    perks: {
      fastChannel: draft.fastChannel,
      maxConcurrent: Number(draft.maxConcurrent),
      addonDiscountBps: Number(draft.discountPercent) * 100,
    },
    sortOrder: Number(draft.sortOrder) || 0,
    userGroupCode: draft.userGroupCode.trim().toLowerCase(),
  };

  return {
    ok: true,
    create: { ...update, code: draft.code.trim(), status: 'offline' },
    update,
  };
}
