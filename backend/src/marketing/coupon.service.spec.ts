import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppError } from '../common/app.exception';
import { CouponService } from './coupon.service';

function coupon(overrides: Record<string, unknown> = {}) {
  const now = new Date();
  return {
    id: 'coupon-1',
    code: 'SAVE10',
    name: '立减券',
    type: 'fixed',
    value: 500,
    thresholdCents: 0,
    scope: 'all',
    productIds: '[]',
    totalCount: 0,
    usedCount: 0,
    perUserLimit: 0,
    status: 'on',
    validFrom: new Date(now.getTime() - 86_400_000),
    validTo: new Date(now.getTime() + 86_400_000),
    ...overrides,
  };
}

describe('CouponService 券规则判定', () => {
  let service: CouponService;

  beforeEach(() => {
    service = new CouponService({} as never);
  });

  const items = [{ productId: 'p1', priceCents: 3000, quantity: 1 }];
  const counts = { pendingReservations: 0, paidOrderCount: 0, usedCount: 0 };

  it('未达门槛时返回 reason 而不抛错', () => {
    const r = service.applyCouponRules(coupon({ thresholdCents: 5000 }), items, counts);
    expect(r.discountCents).toBe(0);
    expect(r.reason).toContain('未达使用门槛');
  });

  it('限量按已核销 + 待支付预占合计判断', () => {
    const r = service.applyCouponRules(coupon({ totalCount: 10, usedCount: 8 }), items, {
      ...counts,
      pendingReservations: 2,
    });
    expect(r.reason).toBe('优惠券已被领完');
  });

  it('指定商品范围不命中时不可用', () => {
    const r = service.applyCouponRules(
      coupon({ scope: 'product', productIds: JSON.stringify(['p2']) }),
      items,
      counts,
    );
    expect(r.reason).toBe('订单商品不在优惠券适用范围内');
  });

  it('折扣券向下取整到分，不超过商品总额', () => {
    const r = service.applyCouponRules(coupon({ type: 'discount', value: 8500 }), items, counts);
    // 3000 - floor(3000 * 8500 / 10000) = 3000 - 2550
    expect(r.discountCents).toBe(450);
  });

  it('固定额券不得超过商品总额', () => {
    const r = service.applyCouponRules(coupon({ value: 999_999 }), items, counts);
    expect(r.discountCents).toBe(3000);
  });
});

describe('CouponService 优惠券删除', () => {
  let prisma: Record<string, any>;
  let service: CouponService;

  beforeEach(() => {
    prisma = {
      coupon: { findUnique: vi.fn(), delete: vi.fn() },
    };
    service = new CouponService(prisma as never);
  });

  it('没有关联订单时物理删除', async () => {
    prisma.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'SAVE10',
      name: '立减券',
      _count: { orders: 0 },
    });
    prisma.coupon.delete.mockResolvedValue({ id: 'coupon-1' });

    await expect(service.deleteCoupon('coupon-1')).resolves.toEqual({
      id: 'coupon-1',
      code: 'SAVE10',
      name: '立减券',
    });
    expect(prisma.coupon.delete).toHaveBeenCalledWith({ where: { id: 'coupon-1' } });
  });

  it('有历史订单时拒绝删除并提示改为停用', async () => {
    prisma.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'SAVE10',
      name: '立减券',
      _count: { orders: 2 },
    });

    const error = await service.deleteCoupon('coupon-1').catch((e) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(40901);
    expect((error as AppError).getResponse()).toMatchObject({
      message: expect.stringContaining('请改为停用'),
    });
    expect(prisma.coupon.delete).not.toHaveBeenCalled();
  });

  it('预检后并发产生订单时，外键错误转为 409', async () => {
    prisma.coupon.findUnique.mockResolvedValue({
      id: 'coupon-1',
      code: 'SAVE10',
      name: '立减券',
      _count: { orders: 0 },
    });
    prisma.coupon.delete.mockRejectedValue(Object.assign(new Error('fk'), { code: 'P2003' }));

    const error = await service.deleteCoupon('coupon-1').catch((e) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(40901);
  });
});
