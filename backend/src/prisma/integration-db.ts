/**
 * 集成测试的 PostgreSQL 隔离库助手（L1.6 集成用例共用）。
 *
 * 为什么需要它：
 *   集成测试要真实跑 schema 与 HTTP 栈，但不能碰 dev / test 档位库。
 *   PostgreSQL 下最干净的隔离单元是 **schema**：同一实例里随机命名，
 *   用例结束 `DROP SCHEMA ... CASCADE`，互不干扰且不需要第二个实例。
 *
 * 约定：
 *   · 基础连接串仍来自 .env.test 的 DATABASE_URL（走 env-files / db-url 同源逻辑）；
 *   · 只允许 PostgreSQL URL，拒绝 `file:`（双轨已下线）；
 *   · schema 名带随机后缀，绝不复用 dev / test 的 public。
 */
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';

const SCHEMA_PREFIX = 'prisma_it';

export interface IsolatedPgSchema {
  /** 随机 schema 名，如 prisma_it_pay_it_ab12cd34 */
  schema: string;
  /** 指向该 schema 的完整 DATABASE_URL（含 ?schema=） */
  url: string;
}

/** 解析基础 PostgreSQL URL：优先进程注入，其次当前档位 env 文件 */
export function resolvePgBaseUrl(): string {
  const fromEnv = (process.env.DATABASE_URL || '').trim();
  if (fromEnv) {
    if (!/^postgres(?:ql)?:\/\//i.test(fromEnv)) {
      throw new Error('DATABASE_URL 必须是 PostgreSQL 连接串（postgresql:// 或 postgres://）');
    }
    return fromEnv;
  }
  // 与后端服务同源：按 NODE_ENV 读档位 env 文件（CommonJS 脚本入口）
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { resolveDbUrl } = require('../../scripts/db-url.js') as {
    resolveDbUrl: () => string;
  };
  return resolveDbUrl();
}

/** 新建一个带随机 schema 的隔离连接串；不创建 schema 本身 */
export function createIsolatedPgSchema(label: string): IsolatedPgSchema {
  const base = resolvePgBaseUrl();
  const schema = `${SCHEMA_PREFIX}_${label.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_${randomBytes(4).toString('hex')}`;
  const parsed = new URL(base);
  parsed.searchParams.set('schema', schema);
  return { schema, url: parsed.toString() };
}

/** 建 schema 并把当前 Prisma schema 推上去（仅 PostgreSQL，无 down migration） */
export function setupIsolatedSchema(iso: IsolatedPgSchema): void {
  execFileSync(
    join(process.cwd(), 'node_modules', '.bin', 'prisma'),
    ['db', 'push', '--schema', 'prisma/schema.prisma'],
    {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: iso.url },
      stdio: 'pipe',
    },
  );
}

/** 清理隔离 schema；失败只告警不抛出，避免清理动作掩盖用例结果 */
export function teardownIsolatedSchema(iso: IsolatedPgSchema): void {
  try {
    const { PrismaPg } = require('@prisma/adapter-pg') as {
      PrismaPg: new (opts: { connectionString: string }) => unknown;
    };
    const { PrismaClient } = require('../generated/prisma/client') as {
      PrismaClient: new (opts: { adapter: unknown }) => {
        $executeRaw: (q: TemplateStringsArray | { sql: string }) => Promise<unknown>;
        $disconnect: () => Promise<void>;
      };
    };
    const adapter = new PrismaPg({ connectionString: iso.url });
    const client = new PrismaClient({ adapter });
    client
      .$executeRaw({
        sql: `DROP SCHEMA IF EXISTS ${JSON.stringify(iso.schema)} CASCADE`,
      })
      .catch(() => undefined)
      .finally(() => client.$disconnect().catch(() => undefined));
  } catch {
    // 清理是尽力而为：随机 schema 名不会撞库，残留可由下次 vacuum/人工清理
  }
}
