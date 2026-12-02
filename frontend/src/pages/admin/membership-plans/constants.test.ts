import { describe, expect, it } from 'vitest';

import { EMPTY_DRAFT, planFormSchema, type PlanDraft } from './constants';
import { toPlanPayload } from './utils';

function draft(patch: Partial<PlanDraft> = {}): PlanDraft {
  return { ...EMPTY_DRAFT, code: 'pro', name: '专业会员', priceYuan: '29.00', ...patch };
}

function issuePaths(
  state: PlanDraft,
  options: { creating: boolean; editingCode: string | null } = {
    creating: true,
    editingCode: null,
  },
): string[] {
  const result = planFormSchema(options).safeParse(state);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('planFormSchema', () => {
  it('新建要求编码为小写字母 / 数字 / 下划线 / 短横线', () => {
    expect(issuePaths(draft({ code: 'Pro!' }))).toContain('code');
    expect(issuePaths(draft({ code: 'pro' }))).not.toContain('code');
  });

  it('编辑时不校验编码（编码创建后锁定）', () => {
    expect(issuePaths(draft({ code: '' }), { creating: false, editingCode: 'pro' })).not.toContain(
      'code',
    );
  });

  it('价格必须是两位小数金额', () => {
    expect(issuePaths(draft({ priceYuan: '29.999' }))).toContain('priceYuan');
    expect(issuePaths(draft({ priceYuan: '0' }))).not.toContain('priceYuan');
  });

  it('只有 free 套餐允许 0 天周期', () => {
    expect(issuePaths(draft({ durationDays: '0' }))).toContain('durationDays');
    expect(
      issuePaths(draft({ durationDays: '0' }), { creating: false, editingCode: 'free' }),
    ).not.toContain('durationDays');
  });

  it('折扣限制在 1~100，并发限制在 0~100', () => {
    expect(issuePaths(draft({ discountPercent: '0' }))).toContain('discountPercent');
    expect(issuePaths(draft({ discountPercent: '101' }))).toContain('discountPercent');
    expect(issuePaths(draft({ maxConcurrent: '101' }))).toContain('maxConcurrent');
  });
});

describe('toPlanPayload', () => {
  it('元 → 分、百分比 → 万分比，新建固定下架', () => {
    const { create, update } = toPlanPayload(
      draft({ priceYuan: '29.9', discountPercent: '95', monthlyCredits: '500' }),
    );
    expect(update.priceCents).toBe(2990);
    expect(update.perks.addonDiscountBps).toBe(9500);
    expect(update.monthlyCredits).toBe(500);
    expect(create.status).toBe('offline');
    expect(create.code).toBe('pro');
  });
});
