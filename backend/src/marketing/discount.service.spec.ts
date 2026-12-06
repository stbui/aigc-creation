import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DiscountService } from './discount.service';

describe('DiscountService 券与活动取更优', () => {
  let prisma: Record<string, any>;
  let membership: { quoteOrder: ReturnType<typeof vi.fn> };
  let coupons: Record<string, ReturnType<typeof vi.fn>>;
  let campaigns: Record<string, ReturnType<typeof vi.fn>>;
  let service: DiscountService;

  const items = [{ productId: 'p1', priceCents: 3000, quantity: 1 }];

  beforeEach(() => {
    prisma = {
      product: {
        findMany: vi
          .fn()
          .mockResolvedValue([
            { id: 'p1', name: '积分包', priceCents: 3000, credits: 300, status: 'active' },
          ]),
      },
    };
    membership = { quoteOrder: vi.fn().mockResolvedValue({ finalCents: 3000 }) };
    coupons = {
      evaluateCoupon: vi.fn().mockResolvedValue({
        discountCents: 0,
        coupon: null,
        reason: null,
      }),
      previewCoupons: vi.fn().mockResolvedValue([]),
    };
    campaigns = { settleBestCampaign: vi.fn().mockResolvedValue(null) };
    service = new DiscountService(
      prisma as never,
      membership as never,
      coupons as never,
      campaigns as never,
    );
  });

  it('券与活动同时可用时取优惠更大的活动', async () => {
    campaigns.settleBestCampaign.mockResolvedValue({
      id: 'campaign-1',
      discount: 1000,
      name: '限时特惠',
      snapshot: { type: 'campaign', campaignId: 'campaign-1' },
    });
    coupons.evaluateCoupon.mockResolvedValue({
      discountCents: 500,
      coupon: { id: 'coupon-1', code: 'SAVE5', name: '满减' },
      reason: null,
    });

    const r = await service.settleDiscount({
      userId: 'user-1',
      items,
      couponCode: 'SAVE5',
    });

    expect(r.source).toBe('campaign');
    expect(r.discountCents).toBe(1000);
    expect(r.snapshot).toMatchObject({
      notStacked: { couponCode: 'SAVE5', couponDiscount: 500 },
    });
  });

  it('平手取券（用户显式输入优先）', async () => {
    campaigns.settleBestCampaign.mockResolvedValue({
      id: 'campaign-1',
      discount: 500,
      name: '限时特惠',
      snapshot: { type: 'campaign' },
    });
    coupons.evaluateCoupon.mockResolvedValue({
      discountCents: 500,
      coupon: { id: 'coupon-1', code: 'SAVE5', name: '满减' },
      reason: null,
    });

    const r = await service.settleDiscount({ userId: 'user-1', items, couponCode: 'SAVE5' });

    expect(r.source).toBe('coupon');
    expect(r.couponId).toBe('coupon-1');
    expect(r.snapshot).toMatchObject({
      notStacked: { campaignId: 'campaign-1', campaignDiscount: 500 },
    });
  });

  it('券不可用时降级为不打折，原因写进快照而不抛错', async () => {
    coupons.evaluateCoupon.mockResolvedValue({
      discountCents: 0,
      coupon: null,
      reason: '未达使用门槛',
    });

    const r = await service.settleDiscount({ userId: 'user-1', items, couponCode: 'SAVE5' });

    expect(r.discountCents).toBe(0);
    expect(r.source).toBeNull();
    expect(r.snapshot).toMatchObject({ couponWarning: '未达使用门槛' });
  });

  it('试算把会员折扣与券优惠分开返回', async () => {
    membership.quoteOrder.mockResolvedValue({ finalCents: 2700 });
    coupons.evaluateCoupon.mockResolvedValue({
      discountCents: 200,
      coupon: { id: 'coupon-1', code: 'SAVE2', name: '立减' },
      reason: null,
    });

    const quote = await service.quoteSettlement({
      userId: 'user-1',
      productIds: ['p1'],
      quantities: [1],
      couponCode: 'SAVE2',
    });

    expect(quote.subtotalCents).toBe(3000);
    expect(quote.memberDiscountCents).toBe(300);
    expect(quote.discountCents).toBe(200);
    expect(quote.payableCents).toBe(2500);
  });
});
