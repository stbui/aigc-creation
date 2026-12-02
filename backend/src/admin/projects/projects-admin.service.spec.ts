import { describe, expect, it, vi } from 'vitest';
import { ProjectsAdminService } from './projects-admin.service';

describe('ProjectsAdminService', () => {
  it('lists projects with project filters', async () => {
    const prisma = {
      project: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    const service = new ProjectsAdminService(prisma as never);
    await expect(service.list({ page: 1, pageSize: 20, email: 'user@example.com' })).resolves.toMatchObject({
      items: [],
      total: 0,
    });
    expect(prisma.project.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ owner: { email: { contains: 'user@example.com' } } }),
    }));
  });

  it('returns per-project results for batch deletion', async () => {
    const prisma = {
      project: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'project-1', ownerId: 'user-1', deletedAt: null,
          _count: { assets: 0, tasks: 0 },
        }),
        update: vi.fn(),
      },
      $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
    };
    const service = new ProjectsAdminService(prisma as never);
    await expect(service.batch(['project-1'], 'delete')).resolves.toMatchObject({
      total: 1, succeeded: 1, failed: 0,
    });
  });
});
