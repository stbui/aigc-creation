import { describe, expect, it, vi } from 'vitest';

import { StatsService } from './stats.service';

/** 本地自然日 key，与 service 内部口径一致 */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

describe('StatsService.overview', () => {
  it('近 7 天按自然日计数，返回完整 7 天且顺序递增', async () => {
    let dayCall = 0;
    const prisma = {
      generationTask: {
        groupBy: vi.fn().mockResolvedValue([]),
        findMany: vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]),
        count: vi.fn().mockImplementation(async () => dayCall++),
      },
      asset: { groupBy: vi.fn().mockResolvedValue([]) },
      project: { count: vi.fn().mockResolvedValue(0) },
    };
    const signedUrl = { displayUrl: (url: string | null | undefined) => url ?? null };
    const service = new StatsService(prisma as never, signedUrl as never);

    const result = await service.overview('user-1');

    expect(result.last7Days).toHaveLength(7);
    expect(result.last7Days.map((d) => d.count)).toEqual([0, 1, 2, 3, 4, 5, 6]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expect(result.last7Days[6].date).toBe(dayKey(today));

    const dates = result.last7Days.map((d) => d.date);
    expect([...dates].sort()).toEqual(dates);

    // 每天一个独立区间，且区间首尾相接
    const ranges = prisma.generationTask.count.mock.calls.map(
      (call) => call[0].where.createdAt as { gte: Date; lt: Date },
    );
    expect(ranges[0].gte.getTime()).toBe(
      new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6).getTime(),
    );
    for (let i = 1; i < ranges.length; i += 1) {
      expect(ranges[i].gte.getTime()).toBe(ranges[i - 1].lt.getTime());
    }
  });
});

