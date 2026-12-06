import type { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';

/**
 * 营销域共用的判定与解析。
 *
 * 这些都跨了至少两个子域（券 / 活动 / 邀请 / 签到），所以不能留在某一个
 * service 里 —— 任一子域拆走后，其余子域就会通过 import service 去拿工具函数，
 * 那是循环依赖的入口。
 */

/** 解析可能损坏的 JSON 字段。回落到默认值而非抛错：一条脏数据不该让整个列表 500 */
export function parseJson<T>(raw: string, fallback: T): T {
  try {
    const v = JSON.parse(raw);
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/**
 * 新用户口径与券的 new_user 范围一致：存在任何已支付 / 退款订单即非新用户。
 *
 * 券（scope = new_user）与活动（audience.onlyNewUsers）必须共用同一条口径，
 * 否则同一用户会被券判为新客、被活动判为老客。
 */
export async function isNewUser(
  userId: string,
  db: Prisma.TransactionClient | PrismaService,
): Promise<boolean> {
  const paidCount = await db.order.count({
    where: {
      userId,
      status: { in: ['paid', 'partial_refunded', 'refunded'] },
    },
  });
  return paidCount === 0;
}

/**
 * 活动人群匹配。
 *
 * eligibleNewUser = null 表示匿名或尚未判定：保留「仅新用户」活动用于拉新；
 * 已登录用户传入真实布尔值，老用户绝不会命中定向活动。
 */
export function audienceMatches(audienceRaw: string, eligibleNewUser: boolean | null): boolean {
  const audience = parseJson<{ onlyNewUsers?: boolean }>(audienceRaw, {});
  return !audience.onlyNewUsers || eligibleNewUser !== false;
}

/**
 * 判断错误是否为唯一约束冲突。
 *
 * ⚠ **必须同时判 P2002 与底层驱动错误**：官方 adapter 正常会映射为 `P2002`，
 * 但保留底层文案兜底，避免 adapter / 版本差异把并发签到变成 500，让幂等分支失效。
 *
 * 底层文案：SQLite 为 "UNIQUE constraint failed"，PostgreSQL 为
 * "duplicate key value violates unique constraint"，两者都兜底。
 */
export function isUniqueViolation(e: any): boolean {
  if (e?.code === 'P2002') return true;
  const msg = String(e?.message ?? '');
  return (
    /UNIQUE constraint failed/i.test(msg) ||
    /duplicate key value violates unique constraint/i.test(msg) ||
    /P2002/i.test(msg)
  );
}
