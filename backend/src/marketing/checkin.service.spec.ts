import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CheckinService } from './checkin.service';

describe('CheckinService 签到幂等与封顶', () => {
  let tx: Record<string, any>;
  let prisma: Record<string, any>;
  let credit: { grant: ReturnType<typeof vi.fn> };
  let service: CheckinService;

  beforeEach(() => {
    tx = {
      checkinRecord: {
        create: vi.fn().mockImplementation(async ({ data }) => ({ id: 'record-1', ...data })),
      },
    };
    prisma = {
      checkinRule: {
        findUnique: vi.fn().mockResolvedValue({
          baseCredits: 5,
          bonusRules: '[]',
          maxStreak: 0,
          dailyCap: 0,
          enabled: true,
        }),
        upsert: vi.fn(),
      },
      checkinRecord: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([]),
      },
      $transaction: vi.fn(async (work: (client: Record<string, any>) => unknown) => work(tx)),
    };
    credit = { grant: vi.fn().mockResolvedValue({}) };
    service = new CheckinService(prisma as never, credit as never);
  });

  it('当天已签到时不再次发放积分', async () => {
    prisma.checkinRecord.findUnique.mockResolvedValue({
      id: 'record-old',
      credits: 5,
      streak: 1,
    });

    await expect(service.checkin('user-1')).resolves.toMatchObject({
      alreadyCheckedIn: true,
      credits: 5,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(credit.grant).not.toHaveBeenCalled();
  });

  it('连续天数达到上限后保持封顶，并按封顶日发放加成', async () => {
    prisma.checkinRule.findUnique.mockResolvedValue({
      baseCredits: 5,
      bonusRules: JSON.stringify([{ day: 2, bonus: 10 }]),
      maxStreak: 2,
      dailyCap: 0,
      enabled: true,
    });
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dayBefore = new Date();
    dayBefore.setDate(dayBefore.getDate() - 2);
    prisma.checkinRecord.findMany.mockResolvedValue([
      { day: localDay(yesterday) },
      { day: localDay(dayBefore) },
    ]);

    await expect(service.checkin('user-1')).resolves.toMatchObject({
      alreadyCheckedIn: false,
      credits: 15,
      streak: 2,
    });
    expect(credit.grant).toHaveBeenCalledWith(
      expect.objectContaining({
        credits: 15,
        idempotencyKey: expect.stringMatching(/^checkin:user-1:/),
      }),
      tx,
    );
  });

  it('签到功能关闭时拒绝执行', async () => {
    prisma.checkinRule.findUnique.mockResolvedValue({
      baseCredits: 5,
      bonusRules: '[]',
      maxStreak: 0,
      dailyCap: 0,
      enabled: false,
    });

    await expect(service.checkin('user-1')).rejects.toMatchObject({ code: 40001 });
  });

  it('重复加成日直接拒绝，不写入规则', async () => {
    await expect(
      service.updateCheckinRule({
        baseCredits: 5,
        bonusRules: [
          { day: 2, bonus: 10 },
          { day: 2, bonus: 20 },
        ],
      }),
    ).rejects.toMatchObject({ code: 40001 });
    expect(prisma.checkinRule.upsert).not.toHaveBeenCalled();
  });
});

function localDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
