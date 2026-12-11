import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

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

/**
 * 按协议构造正确方言的真实 client。
 *
 * Nest 内不要直接调它 —— PrismaModule 的工厂按同一规则提供 PrismaService。
 * 脚本与集成测试请用本函数, 与服务共用同一条选择逻辑。
 */
export function createPrismaClient(url: string): PrismaClient {
  if (!isPostgresUrl(url)) {
    throw new Error('DATABASE_URL 必须是 PostgreSQL 连接串（postgresql:// 或 postgres://）');
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
