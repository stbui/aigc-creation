import { defineConfig } from 'prisma/config';

// Prisma 7: Migrate/CLI 的连接信息从 schema.prisma 的 datasource.url
// 迁移到 prisma.config.ts。
//
// 三个环境统一使用 PostgreSQL。DATABASE_URL 必须显式提供，避免 CLI
// 在错误的本地文件库上生成或应用迁移。
//
// ⚠ 本文件由 jiti 直接加载, **不经过 Nest**, 故拿不到 ConfigService。
// 这里直接调用与 Nest 侧同一份 env-files 模块, 保证两边读到的档位逐字一致 ——
// 若各写一套选择逻辑, 就会出现「Nest 连 test.db、prisma migrate deploy 打
// dev.db」这种最难查的库错位。
import { loadEnvFiles } from './src/config/env-files';

loadEnvFiles(process.env.NODE_ENV, process.cwd());

const url = process.env.DATABASE_URL?.trim() || '';
if (!/^postgres(?:ql)?:\/\//i.test(url)) {
  throw new Error('DATABASE_URL 必须是 PostgreSQL 连接串（postgresql:// 或 postgres://）');
}

// migrate diff 对比迁移目录时需要影子库（Prisma 7 不再接受 CLI 传 shadow url）。
//   · SQLite —— 本地临时文件即可, 不需要额外服务;
//   · PostgreSQL —— 必须显式给 SHADOW_DATABASE_URL（指向可写的独立空库）,
//     未设置时 verify:prisma 会跳过 PG 迁移对比并明确提示, 而不是拿生产库当影子库。
const shadowDatabaseUrl = process.env.SHADOW_DATABASE_URL?.trim() || undefined;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url,
    ...(shadowDatabaseUrl ? { shadowDatabaseUrl } : {}),
  },
});
