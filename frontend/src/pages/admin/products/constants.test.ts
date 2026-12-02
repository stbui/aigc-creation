import { describe, expect, it } from 'vitest';

import { EMPTY_DRAFT, productFormSchema, type ProductDraft } from './constants';
import { toProductPayload } from './utils';

function draft(patch: Partial<ProductDraft> = {}): ProductDraft {
  return {
    ...EMPTY_DRAFT,
    sku: 'credits-100',
    name: '100 积分包',
    priceYuan: '9.90',
    credits: '100',
    ...patch,
  };
}

function issuePaths(state: ProductDraft, creating = true): string[] {
  const result = productFormSchema({ creating }).safeParse(state);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('productFormSchema', () => {
  it('新建要求 SKU 只含字母、数字与连字符', () => {
    expect(issuePaths(draft({ sku: 'credits_100' }))).toContain('sku');
    expect(issuePaths(draft({ sku: 'credits-100' }))).not.toContain('sku');
  });

  it('编辑时不校验 SKU（已锁定，不参与提交）', () => {
    expect(issuePaths(draft({ sku: 'bad sku' }), false)).not.toContain('sku');
  });

  it('售价格式不合法时报错，划线价只在填写时校验', () => {
    expect(issuePaths(draft({ priceYuan: '9.999' }))).toContain('priceYuan');
    expect(issuePaths(draft({ originalPriceYuan: '' }))).not.toContain('originalPriceYuan');
    expect(issuePaths(draft({ originalPriceYuan: 'x' }))).toContain('originalPriceYuan');
  });

  it('周期限购只校验当前策略字段', () => {
    expect(issuePaths(draft({ saleStrategy: 'periodic', periodDays: '0' }))).toContain(
      'periodDays',
    );
    expect(issuePaths(draft({ saleStrategy: 'inventory', stockTotal: '0' }))).toContain(
      'stockTotal',
    );
    expect(issuePaths(draft({ saleStrategy: 'unlimited', stockTotal: '0' }))).not.toContain(
      'stockTotal',
    );
  });

  it('限时售卖必须开始早于结束', () => {
    const paths = issuePaths(
      draft({
        saleStrategy: 'timed',
        saleStartAt: '2026-01-02T00:00',
        saleEndAt: '2026-01-01T00:00',
      }),
    );
    expect(paths).toContain('saleStartAt');
  });
});

describe('toProductPayload', () => {
  it('元 → 分，新建固定下架并带默认排序', () => {
    const { create } = toProductPayload(draft({ sortOrder: '' }));
    expect(create.priceCents).toBe(990);
    expect(create.status).toBe('offline');
    expect(create.sortOrder).toBe(100);
  });

  it('只提交当前策略的专属字段', () => {
    const { update } = toProductPayload(
      draft({
        saleStrategy: 'periodic',
        periodDays: '30',
        periodPurchaseLimit: '2',
        stockTotal: '9',
      }),
    );
    expect(update.periodDays).toBe(30);
    expect(update.stockTotal).toBeUndefined();
  });

  it('更新时空划线价显式传 null，清空旧值', () => {
    const { update } = toProductPayload(draft({ originalPriceYuan: '' }));
    expect(update.originalPriceCents).toBeNull();
  });
});
