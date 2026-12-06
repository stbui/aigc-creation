import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InviteService } from './invite.service';

describe('InviteService 邀请绑定与奖励幂等', () => {
  let tx: Record<string, any>;
  let prisma: Record<string, any>;
  let credit: { grant: ReturnType<typeof vi.fn> };
  let service: InviteService;

  beforeEach(() => {
    tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      user: { findUnique: vi.fn().mockResolvedValue({ id: 'inviter-1' }) },
      inviteRelation: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'relation-1' }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      order: { count: vi.fn().mockResolvedValue(0) },
      inviteRewardRule: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    prisma = {
      inviteRewardRule: { findUnique: vi.fn().mockResolvedValue(null) },
      inviteRelation: { findMany: vi.fn().mockResolvedValue([]) },
      $transaction: vi.fn(async (work: (client: Record<string, any>) => unknown) => work(tx)),
    };
    credit = { grant: vi.fn().mockResolvedValue({}) };
    service = new InviteService(prisma as never, credit as never);
  });

  it('用户行锁先于邀请人和付费记录读取', async () => {
    await expect(
      service.bindInvite({ inviteCode: ' abcd1234 ', inviteeId: 'invitee-1' }),
    ).resolves.toMatchObject({ bound: true, relationId: 'relation-1' });

    expect(tx.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { inviteCode: 'ABCD1234' } }),
    );
    expect(tx.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.user.findUnique.mock.invocationCallOrder[0],
    );
  });

  it('已有已支付订单时拒绝补绑邀请码', async () => {
    tx.order.count.mockResolvedValue(1);

    await expect(
      service.bindInvite({ inviteCode: 'ABCD1234', inviteeId: 'invitee-1' }),
    ).resolves.toEqual({ bound: false, reason: 'already_paid' });
    expect(tx.inviteRelation.create).not.toHaveBeenCalled();
  });

  it('已绑定关系不会被覆盖', async () => {
    tx.inviteRelation.findUnique.mockResolvedValue({
      id: 'relation-old',
      rewardStatus: 'granted',
    });

    await expect(
      service.bindInvite({ inviteCode: 'ABCD1234', inviteeId: 'invitee-1' }),
    ).resolves.toEqual({ bound: false, reason: 'already_bound' });
    expect(tx.inviteRelation.create).not.toHaveBeenCalled();
  });

  it('并发唯一约束冲突按已绑定返回', async () => {
    tx.inviteRelation.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.bindInvite({ inviteCode: 'ABCD1234', inviteeId: 'invitee-1' }),
    ).resolves.toEqual({ bound: false, reason: 'already_bound' });
  });

  it('条件更新抢占 pending 后只发放一次双方奖励', async () => {
    const relation = {
      id: 'relation-1',
      inviterId: 'inviter-1',
      inviteeId: 'invitee-1',
      rewardStatus: 'pending',
    };
    tx.inviteRelation.findUnique.mockResolvedValue(relation);
    tx.inviteRelation.updateMany.mockImplementation(async () => {
      if (relation.rewardStatus !== 'pending') return { count: 0 };
      relation.rewardStatus = 'granted';
      return { count: 1 };
    });
    tx.inviteRewardRule.findUnique.mockResolvedValue({
      valid: true,
      inviterCredits: 20,
      inviteeCredits: 10,
    });

    await expect(service.grantInviteReward('relation-1')).resolves.toEqual({
      granted: true,
      credits: 30,
    });
    await expect(service.grantInviteReward('relation-1')).resolves.toEqual({
      granted: false,
      credits: 0,
    });

    expect(credit.grant).toHaveBeenCalledTimes(2);
    expect(credit.grant).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ idempotencyKey: 'invite:relation-1:inviter' }),
      tx,
    );
    expect(credit.grant).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ idempotencyKey: 'invite:relation-1:invitee' }),
      tx,
    );
  });

  it('注册奖励 pending 关系会由补偿任务重新发放', async () => {
    prisma.inviteRewardRule.findUnique.mockResolvedValue({
      id: 'default',
      valid: true,
      triggerOn: 'register',
      inviterCredits: 20,
      inviteeCredits: 10,
    });
    prisma.inviteRelation.findMany.mockResolvedValue([{ id: 'relation-1' }, { id: 'relation-2' }]);
    vi.spyOn(service, 'grantInviteReward')
      .mockResolvedValueOnce({ granted: true, credits: 30 })
      .mockResolvedValueOnce({ granted: true, credits: 30 });

    await expect(service.retryPendingRegisterRewards(100)).resolves.toEqual({
      attempted: 2,
      granted: 2,
      failed: 0,
    });
    expect(prisma.inviteRelation.findMany).toHaveBeenCalledWith({
      where: { rewardStatus: 'pending' },
      select: { id: true },
      orderBy: { boundAt: 'asc' },
      take: 100,
    });
    expect(service.grantInviteReward).toHaveBeenNthCalledWith(1, 'relation-1');
    expect(service.grantInviteReward).toHaveBeenNthCalledWith(2, 'relation-2');
  });

  it('单条补发失败不阻塞后续 pending 关系', async () => {
    prisma.inviteRewardRule.findUnique.mockResolvedValue({
      id: 'default',
      valid: true,
      triggerOn: 'register',
      inviterCredits: 20,
      inviteeCredits: 10,
    });
    prisma.inviteRelation.findMany.mockResolvedValue([
      { id: 'relation-fail' },
      { id: 'relation-ok' },
    ]);
    vi.spyOn(service, 'grantInviteReward')
      .mockRejectedValueOnce(new Error('database is locked'))
      .mockResolvedValueOnce({ granted: true, credits: 30 });

    await expect(service.retryPendingRegisterRewards()).resolves.toEqual({
      attempted: 2,
      granted: 1,
      failed: 1,
    });
    expect(service.grantInviteReward).toHaveBeenCalledTimes(2);
    expect(service.grantInviteReward).toHaveBeenLastCalledWith('relation-ok');
  });

  it('非 register 规则不扫描 pending', async () => {
    prisma.inviteRewardRule.findUnique.mockResolvedValue({
      id: 'default',
      valid: true,
      triggerOn: 'first_pay',
      inviterCredits: 20,
      inviteeCredits: 10,
    });
    const grant = vi.spyOn(service, 'grantInviteReward');

    await expect(service.retryPendingRegisterRewards()).resolves.toEqual({
      attempted: 0,
      granted: 0,
      failed: 0,
    });
    expect(prisma.inviteRelation.findMany).not.toHaveBeenCalled();
    expect(grant).not.toHaveBeenCalled();
  });
});
