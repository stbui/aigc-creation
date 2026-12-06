import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppError } from '../common/app.exception';
import { CampaignService } from './campaign.service';

describe('CampaignService 活动删除', () => {
  let prisma: Record<string, any>;
  let service: CampaignService;

  beforeEach(() => {
    prisma = {
      campaign: { findUnique: vi.fn(), delete: vi.fn() },
      // 删除预检还要数限时免费账单（BillingOrder.promotionId）
      billingOrder: { count: vi.fn().mockResolvedValue(0) },
    };
    service = new CampaignService(prisma as never);
  });

  it('没有关联订单时物理删除', async () => {
    prisma.campaign.findUnique.mockResolvedValue({
      id: 'campaign-1',
      name: '限时特惠',
      _count: { orders: 0 },
    });
    prisma.campaign.delete.mockResolvedValue({ id: 'campaign-1' });

    await expect(service.deleteCampaign('campaign-1')).resolves.toEqual({
      id: 'campaign-1',
      name: '限时特惠',
    });
    expect(prisma.campaign.delete).toHaveBeenCalledWith({ where: { id: 'campaign-1' } });
  });

  it('有历史订单时拒绝删除并提示改为下线', async () => {
    prisma.campaign.findUnique.mockResolvedValue({
      id: 'campaign-1',
      name: '限时特惠',
      _count: { orders: 3 },
    });

    const error = await service.deleteCampaign('campaign-1').catch((e) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(40901);
    expect((error as AppError).getResponse()).toMatchObject({
      message: expect.stringContaining('请改为下线'),
    });
    expect(prisma.campaign.delete).not.toHaveBeenCalled();
  });

  it('限时免费账单也算引用，删除预检一并拦截', async () => {
    prisma.campaign.findUnique.mockResolvedValue({
      id: 'campaign-1',
      name: '限时免费',
      _count: { orders: 0 },
    });
    prisma.billingOrder.count.mockResolvedValue(2);

    const error = await service.deleteCampaign('campaign-1').catch((e) => e);
    expect((error as AppError).code).toBe(40901);
    expect((error as AppError).getResponse()).toMatchObject({
      message: expect.stringContaining('限时免费账单'),
    });
  });

  it('预检后并发产生订单时，外键错误转为 409', async () => {
    prisma.campaign.findUnique.mockResolvedValue({
      id: 'campaign-1',
      name: '限时特惠',
      _count: { orders: 0 },
    });
    prisma.campaign.delete.mockRejectedValue(Object.assign(new Error('fk'), { code: 'P2003' }));

    const error = await service.deleteCampaign('campaign-1').catch((e) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(40901);
  });
});

describe('CampaignService 人群定向', () => {
  let prisma: Record<string, any>;
  let service: CampaignService;

  beforeEach(() => {
    prisma = {
      campaign: { findMany: vi.fn() },
      order: { count: vi.fn().mockResolvedValue(0) },
    };
    service = new CampaignService(prisma as never);
  });

  it('已付费用户看不到定向新客弹窗，且付费状态只查一次', async () => {
    const now = new Date();
    prisma.campaign.findMany.mockResolvedValue([
      {
        id: 'popup-1',
        name: '新客弹窗 1',
        audience: JSON.stringify({ onlyNewUsers: true }),
        payload: JSON.stringify({ title: '新人礼' }),
        startAt: now,
        endAt: new Date(now.getTime() + 86_400_000),
      },
      {
        id: 'popup-2',
        name: '新客弹窗 2',
        audience: JSON.stringify({ onlyNewUsers: true }),
        payload: JSON.stringify({ title: '新人礼 2' }),
        startAt: now,
        endAt: new Date(now.getTime() + 86_400_000),
      },
    ]);
    prisma.order.count.mockResolvedValue(1);

    await expect(service.activePopupCampaign('paid-user')).resolves.toBeNull();
    expect(prisma.order.count).toHaveBeenCalledTimes(1);
  });

  it('匿名访问保留定向新客弹窗', async () => {
    const now = new Date();
    prisma.campaign.findMany.mockResolvedValue([
      {
        id: 'popup-1',
        name: '新客弹窗',
        audience: JSON.stringify({ onlyNewUsers: true }),
        payload: JSON.stringify({ title: '新人礼' }),
        startAt: now,
        endAt: new Date(now.getTime() + 86_400_000),
      },
    ]);

    const popup = await service.activePopupCampaign(undefined);
    expect(popup?.id).toBe('popup-1');
    expect(prisma.order.count).not.toHaveBeenCalled();
  });
});
