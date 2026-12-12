/**
 * 测试档系统设置种子：开启邮箱验证旁路。
 *
 * 注册在非旁路下必须走邮箱验证码，而测试环境没有收件通道；
 * `db:reset:test` 重建库后若不写这一行，所有依赖注册的冒烟脚本都会 400。
 * 生产环境不跑该种子，且 AuthService 只认 NODE_ENV=test 下的旁路。
 */
import { createPrismaClient } from '../src/prisma/create-prisma-client';
const { resolveDbUrl } = require('./db-url');

const prisma = createPrismaClient(resolveDbUrl());

async function main(): Promise<void> {
  await prisma.systemSetting.upsert({
    where: { key: 'system.emailVerificationBypass' },
    update: { value: 'true' },
    create: { key: 'system.emailVerificationBypass', value: 'true' },
  });
  console.log('[seed] 邮箱验证旁路已开启 (system.emailVerificationBypass=true)');
}

main()
  .catch((err) => {
    console.error('[seed] 失败:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
