import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import { AdminCampaignsController } from './marketing/campaigns.controller';
import { CampaignListQueryDto, CouponListQueryDto } from './dto/marketing.dto';

describe('AdminCampaignsController', () => {
  it('把活动列表的日期筛选传给 service', async () => {
    const marketing = { listCampaigns: vi.fn().mockResolvedValue({ items: [] }) };
    const controller = new AdminCampaignsController(marketing as never);

    await controller.list({
      page: 2,
      pageSize: 10,
      type: 'limited_price',
      status: 'active',
      effective: 'live',
      keyword: '春季',
      from: '2026-12-01',
      to: '2026-12-04',
    });

    expect(marketing.listCampaigns).toHaveBeenCalledWith({
      page: 2,
      pageSize: 10,
      type: 'limited_price',
      status: 'active',
      effective: 'live',
      keyword: '春季',
      from: '2026-12-01',
      to: '2026-12-04',
    });
  });
});

describe('营销列表日期查询 DTO', () => {
  it('接受日期或完整 ISO-8601 时间', async () => {
    const campaign = plainToInstance(CampaignListQueryDto, {
      from: '2026-12-01',
      to: '2026-12-04T23:59:59.999Z',
    });
    const coupon = plainToInstance(CouponListQueryDto, {
      from: '2026-12-01',
      to: '2026-12-04',
    });

    await expect(validate(campaign)).resolves.toHaveLength(0);
    await expect(validate(coupon)).resolves.toHaveLength(0);
  });

  it('拒绝非法日期，避免 service 构造 Invalid Date', async () => {
    const campaign = plainToInstance(CampaignListQueryDto, {
      from: '2026-02-30',
      to: 'not-a-date',
    });
    const coupon = plainToInstance(CouponListQueryDto, { from: '2026/12/01' });

    await expect(validate(campaign)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'from' }),
        expect.objectContaining({ property: 'to' }),
      ]),
    );
    await expect(validate(coupon)).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ property: 'from' })]),
    );
  });
});
