import { describe, expect, it } from 'vitest';
import { ENV_SPECS } from '../config/env.validation';
import { createPrismaClient, isPostgresUrl, splitConnectionUrl } from './create-prisma-client';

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

describe('splitConnectionUrl', () => {
  it('没有 schema 参数时原样返回连接串', () => {
    const url = 'postgresql://u:p@127.0.0.1:5432/huojue_test';
    expect(splitConnectionUrl(url)).toEqual({ connectionString: url });
  });

  it('拆出 schema 并从连接串移除该参数', () => {
    const { connectionString, schema } = splitConnectionUrl(
      'postgresql://u:p@127.0.0.1:5432/huojue_test?schema=prisma_it_x_ab12cd34',
    );
    expect(schema).toBe('prisma_it_x_ab12cd34');
    expect(connectionString).not.toContain('schema=');
    expect(new URL(connectionString).pathname).toBe('/huojue_test');
  });

  it('保留其它查询参数', () => {
    const { connectionString, schema } = splitConnectionUrl(
      'postgresql://u:p@127.0.0.1:5432/huojue_test?schema=iso_1&sslmode=disable',
    );
    expect(schema).toBe('iso_1');
    expect(new URL(connectionString).searchParams.get('sslmode')).toBe('disable');
  });

  it('schema 名会拼进 search_path，非法标识符直接拒绝', () => {
    expect(() =>
      splitConnectionUrl('postgresql://u:p@127.0.0.1:5432/huojue_test?schema=a%22b'),
    ).toThrow(/schema 参数非法/);
    expect(() =>
      splitConnectionUrl('postgresql://u:p@127.0.0.1:5432/huojue_test?schema=a-b'),
    ).toThrow(/schema 参数非法/);
  });
});
