import type { Prisma } from '../generated/prisma/client';

import { AppError } from '../common/app.exception';

/**
 * 在写事务内锁住目标用户，并阻止「最后一个启用管理员」被降级/禁用/删除。
 *
 * 如果先 count 再 update，两个并发请求可以同时读到 2 个管理员，随后各自把
 * 对方停用。这里先 UPDATE 全部启用管理员：SQLite 下它取得全库写锁，
 * PostgreSQL 下它锁住管理员集合。随后再 count，后续事务只能在前一个事务
 * 完成后重新读取管理员数量。
 */
export async function lockAndAssertActiveAdminMutable(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$executeRaw`
    UPDATE "User"
    SET "tokenVersion" = "tokenVersion"
    WHERE "role" = 'admin' AND "status" = 'active'
  `;

  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!user) return;
  if (user.role !== 'admin' || user.status !== 'active') return;

  const activeAdminCount = await tx.user.count({
    where: { role: 'admin', status: 'active' },
  });
  if (activeAdminCount <= 1) {
    throw new AppError(40901, '至少保留一个启用的管理员', 409);
  }
}
