import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

// Prisma 7 breaking change: datasource url 不再写在 schema.prisma,
// 必须通过 driver adapter 传给 PrismaClient 构造函数。
// 详见 https://pris.ly/d/prisma7-client-config
//
// 本文件刻意不依赖 Nest：运维脚本与集成测试没有 Nest 容器也要复用
// 同一条 PostgreSQL 连接逻辑，避免服务与脚本连接不同数据库。
// Nest 侧由 prisma.module.ts 的工厂调用, 并把 PrismaService 的类型/令牌
// 再导出（见 prisma.service.ts）。

export function isPostgresUrl(url: string | undefined | null): boolean {
  const value = (url ?? '').trim().toLowerCase();
  return value.startsWith('postgresql://') || value.startsWith('postgres://');
}

/** 连接池参数；未提供时使用本文件的默认值（脚本与集成测试直接复用） */
export interface PrismaPoolOptions {
  /** 连接池上限 */
  max?: number;
  /** 从池里取连接的最长等待；超时快速失败，而不是无限挂起 */
  connectionTimeoutMillis?: number;
  /** 单条语句超时；0 = 不限制（pg 默认） */
  statementTimeoutMs?: number;
}

/**
 * 池上限默认值。
 *
 * 此前把连接池完全交给 pg 默认值（10），而 worker 并发默认 64、计费与
 * 会员又都在交互式事务里：高峰期表现是事务排队、请求尾延迟抬高，而不是
 * 报错，很难从日志定位。20 条连接足够覆盖短事务，也不会把数据库连接数
 * 按实例数放大得失控（上限按实例累加，部署时还要看 PG 的 max_connections）。
 */
const DEFAULT_POOL_MAX = 20;
/** 取连接超时：池耗尽时 10 秒内给出明确失败 */
const DEFAULT_CONNECTION_TIMEOUT_MS = 10_000;

/** PostgreSQL 标识符形态：schema 会拼进连接的 search_path，不接受其它字符 */
const SAFE_SCHEMA_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

export interface SplitConnectionUrl {
  connectionString: string;
  schema?: string;
}

/**
 * 拆出连接串里的 schema 参数。
 *
 * Prisma 7 经 driver adapter 建连，`?schema=` 不再由查询引擎解析：模型查询
 * 按 adapter 的 `schema` 选项生成表前缀，手写 SQL 只认连接的 `search_path`。
 * 任何一边缺传，那部分查询仍落在 `public` —— 集成测试的随机 schema 因此形同
 * 虚设，用例会读到档位真实库里的数据。
 */
export function splitConnectionUrl(url: string): SplitConnectionUrl {
  const parsed = new URL(url);
  const schema = parsed.searchParams.get('schema') ?? undefined;
  if (!schema) return { connectionString: url };
  if (!SAFE_SCHEMA_NAME.test(schema)) {
    throw new Error(`DATABASE_URL 的 schema 参数非法：${schema}`);
  }
  parsed.searchParams.delete('schema');
  return { connectionString: parsed.toString(), schema };
}

/**
 * 按协议构造正确方言的真实 client。
 *
 * Nest 内不要直接调它 —— PrismaModule 的工厂按同一规则提供 PrismaService。
 * 脚本与集成测试请用本函数, 与服务共用同一条选择逻辑。
 */
export function createPrismaClient(url: string, pool: PrismaPoolOptions = {}): PrismaClient {
  if (!isPostgresUrl(url)) {
    throw new Error('DATABASE_URL 必须是 PostgreSQL 连接串（postgresql:// 或 postgres://）');
  }
  const { connectionString, schema } = splitConnectionUrl(url);
  return new PrismaClient({
    adapter: new PrismaPg(
      {
        connectionString,
        max: pool.max ?? DEFAULT_POOL_MAX,
        connectionTimeoutMillis: pool.connectionTimeoutMillis ?? DEFAULT_CONNECTION_TIMEOUT_MS,
        // pg 把 0 视为「不设置」；显式写 false 与默认行为一致
        statement_timeout: pool.statementTimeoutMs ? pool.statementTimeoutMs : false,
        ...(schema ? { options: `-c search_path=${schema}` } : {}),
      },
      schema ? { schema } : undefined,
    ),
  });
}
