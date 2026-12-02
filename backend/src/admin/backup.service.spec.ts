import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupService } from './backup.service';

// 备份改用 pg_dump 子进程；本用例只关心「同秒文件名唯一」，mock 掉外部进程，
// 让它按 pg_dump 的 --file 参数写一个占位 SQL 文件即可，无需真实 PG 实例。
vi.mock('child_process', () => ({
  execFile: (
    _cmd: string,
    args: string[],
    _opts: unknown,
    cb: (err: Error | null, stdout: string, stderr: string) => void,
  ) => {
    const target = args[args.indexOf('--file') + 1];
    writeFileSync(target, '-- PostgreSQL database dump\n\\unrestrict xyz\n');
    cb(null, '', '');
  },
}));

describe('BackupService', () => {
  let dir: string;
  let service: BackupService;
  let create: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'huojue-backup-'));
    const rows = new Map<string, Record<string, unknown>>();
    let sequence = 0;
    create = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      if (rows.has(String(data.filename))) {
        throw new Error('Unique constraint failed on the fields: (`filename`)');
      }
      const row = {
        id: `backup-${++sequence}`,
        ...data,
        status: data.status ?? 'pending',
        errorMessage: null,
        verified: false,
        verifiedAt: null,
        verifyReport: null,
        verifyWarnings: null,
        createdAt: new Date(),
      };
      rows.set(String(data.filename), row);
      return row;
    });
    const prisma = {
      backupRecord: {
        create,
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = [...rows.values()].find((item) => item.id === where.id);
          if (!row) throw new Error('backup record not found');
          Object.assign(row, data);
          return row;
        }),
      },
    };
    const config = {
      get: (key: string) => {
        if (key === 'path.backups') return join(dir, 'backups');
        if (key === 'db.url') return 'postgresql://huojue:huojue@127.0.0.1:5432/huojue_test?schema=public';
        return undefined;
      },
    };

    service = new BackupService(prisma as never, config as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });

  it('同一秒内连续备份使用不同文件名', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-04T02:30:15.000Z'));

    const first = await service.run('manual');
    const second = await service.run('manual');

    expect(create).toHaveBeenCalledTimes(2);
    expect(second.filename).not.toBe(first.filename);
  });

  it('保留份数清理会处理未验证的旧成功备份', async () => {
    const old = {
      id: 'backup-old',
      filename: 'old.sql',
      sizeBytes: 10,
      status: 'succeeded',
      verified: false,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
    };
    const latest = {
      id: 'backup-latest',
      filename: 'latest.sql',
      sizeBytes: 20,
      status: 'succeeded',
      verified: false,
      createdAt: new Date('2026-11-02T00:00:00.000Z'),
    };
    const deleteMany = vi.fn(async ({ where }: { where: { id: { in: string[] } } }) => ({
      count: where.id.in.length,
    }));
    const findMany = vi.fn(
      async ({ where, skip }: { where: { status: string; verified?: boolean }; skip: number }) =>
        [latest, old]
          .filter(
            (row) =>
              row.status === where.status &&
              (where.verified === undefined || row.verified === where.verified),
          )
          .slice(skip),
    );
    const pruneService = new BackupService(
      { backupRecord: { findMany, deleteMany } } as never,
      {
        get: (key: string) => {
          if (key === 'path.backups') return join(dir, 'backups');
          if (key === 'db.url') return 'postgresql://huojue:huojue@127.0.0.1:5432/huojue_test?schema=public';
          return undefined;
        },
      } as never,
    );
    const backupDir = join(dir, 'backups');
    mkdirSync(backupDir, { recursive: true });
    writeFileSync(join(backupDir, old.filename), 'old');
    writeFileSync(join(backupDir, latest.filename), 'latest');

    await expect(pruneService.prune(1)).resolves.toEqual({ removed: 1, freedBytes: 10 });
    expect(findMany).toHaveBeenCalledWith({
      where: { status: 'succeeded' },
      orderBy: { createdAt: 'desc' },
      skip: 1,
    });
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: { in: [old.id] } } });
    expect(() => unlinkSync(join(backupDir, old.filename))).toThrow();
  });

});
