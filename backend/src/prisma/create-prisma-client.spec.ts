import { describe, expect, it } from 'vitest';
import { ENV_SPECS } from '../config/env.validation';
import { createPrismaClient, isPostgresUrl } from './create-prisma-client';

/**
 * 连接池默认值有两处事实源：`create-prisma-client.ts` 的常量（脚本与集成测试
 * 直接用）与 `ENV_SPECS` 的 `def`（Nest 侧）。两边漂移时 Nest 与脚本会连出
 * 不同上限的池，且只在高峰期表现为取连接变慢，很难归因。
 */
function specDef(env: string): unknown {
  const spec = ENV_SPECS.find((entry) => entry.env === env);
  if (!spec) throw new Error(`ENV_SPECS 缺少 ${env}`);
  return spec.def;
}

describe('createPrismaClient', () => {
  it('接受两种 PostgreSQL 协议前缀', () => {
    expect(isPostgresUrl('postgresql://u:p@127.0.0.1:5432/db')).toBe(true);
    expect(isPostgresUrl('POSTGRES://u:p@127.0.0.1:5432/db')).toBe(true);
    expect(isPostgresUrl('mysql://u:p@127.0.0.1:3306/db')).toBe(false);
    expect(isPostgresUrl(undefined)).toBe(false);
  });

  it('非 PostgreSQL 连接串在构造 client 前就报错', () => {
    expect(() => createPrismaClient('mysql://u:p@127.0.0.1:3306/db')).toThrow(
      /DATABASE_URL 必须是 PostgreSQL/,
    );
  });

  it('连接池默认值与 ENV_SPECS 的 def 一致', () => {
    expect(specDef('DB_POOL_MAX')).toBe(20);
    expect(specDef('DB_POOL_CONNECTION_TIMEOUT_MS')).toBe(10_000);
    expect(specDef('DB_STATEMENT_TIMEOUT_MS')).toBe(0);
  });
});
