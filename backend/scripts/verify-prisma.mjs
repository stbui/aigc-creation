/** Prisma PostgreSQL schema gate. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const BACKEND_ROOT = resolve(import.meta.dirname, '..');
const PRISMA_BIN = join(BACKEND_ROOT, 'node_modules', '.bin', 'prisma');
const SCHEMA = join(BACKEND_ROOT, 'prisma', 'schema.prisma');
const MIGRATIONS = join(BACKEND_ROOT, 'prisma', 'migrations');

function run(args, label, env = process.env) {
  try {
    return execFileSync(PRISMA_BIN, args, {
      cwd: BACKEND_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env,
    });
  } catch (error) {
    const detail = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
    console.error(`[fail] ${label}${detail ? `\n${detail}` : ''}`);
    process.exit(error.status ?? 1);
  }
}

if (!existsSync(PRISMA_BIN) || !existsSync(SCHEMA) || !existsSync(MIGRATIONS)) {
  console.error('[fail] Prisma CLI、schema.prisma 或 migrations 目录不存在（先执行 npm ci）');
  process.exit(1);
}

run(['validate', '--schema', SCHEMA], 'prisma validate (PostgreSQL)');

const tmpDir = mkdtempSync(join(tmpdir(), 'huojue-prisma-format-'));
try {
  const copy = join(tmpDir, 'schema.prisma');
  copyFileSync(SCHEMA, copy);
  run(['format', '--schema', copy], 'prisma format (PostgreSQL)');
  if (readFileSync(SCHEMA, 'utf8') !== readFileSync(copy, 'utf8')) {
    console.error('[fail] schema.prisma 未按 prisma format 格式化');
    process.exit(1);
  }
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}

const shadow = (process.env.SHADOW_DATABASE_URL || '').trim();
if (!shadow) {
  console.warn('[skip] 未设置 SHADOW_DATABASE_URL，跳过 PostgreSQL 迁移 diff；CI/发布前必须提供独立影子库');
} else {
  run(
    ['migrate', 'diff', '--from-migrations', MIGRATIONS, '--to-schema', SCHEMA, '--exit-code'],
    'prisma migrate diff（PostgreSQL schema 与迁移不一致）',
    { ...process.env, DATABASE_URL: shadow, SHADOW_DATABASE_URL: shadow },
  );
}

console.log('Prisma 校验通过：PostgreSQL schema、格式与迁移目录一致。');
