import { Injectable, Logger } from '@nestjs/common';
import { AppError } from '../common/app.exception';
import { CreditService } from '../credits/credit.service';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { lockUserRow } from '../account/user-row-lock';
import type { InviteRuleInput, InviteTrigger } from './marketing.types';
import { isUniqueViolation } from './marketing.util';

/** 邀请关系列表查询条件（后台） */
export interface InviteListQuery {
  page?: number;
  pageSize?: number;
  rewardStatus?: string;
  keyword?: string;
  from?: string;
  to?: string;
}

/**
 * 邀请分销子域。
 *
 * 职责边界：
 *   - 邀请规则读写
 *   - 邀请码的惰性生成与唯一性
 *   - 邀请关系的绑定（自邀请 / 已绑定 / 已付费三种拒绝）
 *   - 奖励发放的幂等闸（pending → granted 条件更新）
 *
 * **为什么发奖必须幂等**：支付回调可重复到达，重复发放 = 直接资损。
 * 条件更新与两笔积分发放处于同一事务，任一笔失败都回滚为 pending，可完整重试。
 *
 * **为什么绑定时要锁用户行**：与 `OrderPaymentService.markPaid` 用同一把锁，
 * 关闭「已付费检查通过后、创建关系前恰好完成支付」的窗口。锁必须先于所有读取。
 */
@Injectable()
export class InviteService {
  private readonly log = new Logger(InviteService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly credit: CreditService,
  ) {}

  // ════════════════════════════════════════════════════════════════
  // 规则
  // ════════════════════════════════════════════════════════════════

  /** 读取邀请规则（不存在则返回默认值，不自动落库 —— 读取不该有副作用） */
  async getInviteRule() {
    const row = await this.prisma.inviteRewardRule.findUnique({ where: { id: 'default' } });
    return {
      inviterCredits: row?.inviterCredits ?? 0,
      inviteeCredits: row?.inviteeCredits ?? 0,
      triggerOn: (row?.triggerOn ?? 'first_pay') as InviteTrigger,
      valid: row?.valid ?? true,
      updatedAt: row?.updatedAt ?? null,
      /** 未配置过 —— 前端据此提示「当前未配置奖励，邀请不会发放积分」 */
      configured: Boolean(row),
    };
  }

  async updateInviteRule(dto: InviteRuleInput) {
    const row = await this.prisma.inviteRewardRule.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        inviterCredits: dto.inviterCredits,
        inviteeCredits: dto.inviteeCredits,
        triggerOn: dto.triggerOn,
        valid: dto.valid ?? true,
      },
      update: {
        inviterCredits: dto.inviterCredits,
        inviteeCredits: dto.inviteeCredits,
        triggerOn: dto.triggerOn,
        valid: dto.valid ?? true,
      },
    });
    return this.getInviteRule().then((r) => ({ ...r, updatedAt: row.updatedAt }));
  }

  // ════════════════════════════════════════════════════════════════
  // 邀请码与绑定
  // ════════════════════════════════════════════════════════════════

  /**
   * 获取或生成用户邀请码（惰性生成，幂等）。
   *
   * 码取自 `User.inviteCode`（unique），不放在 InviteRelation：
   * 从码反查邀请人必须可靠，而关系表里没有「从未邀请过任何人」的记录，
   * 若码只存在关系表，这类用户将永远无法生成邀请链接。
   *
   * 生成规则：id 尾 6 位大写 + 2 位校验位。
   * 用可读的字母数字而非纯随机串 —— 邀请码要能被人抄写 / 口述。
   * 校验位不参与业务判定，只帮助用户发现抄错。
   */
  async ensureInviteCode(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, inviteCode: true },
    });
    if (!user) throw new AppError(40400, '用户不存在', 404);
    if (user.inviteCode) return user.inviteCode;

    const base = user.id
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(-6)
      .toUpperCase()
      .padStart(6, 'X');
    const candidate = base + checksumOf(base);

    // 撞码极罕见（尾部 6 位相同才会），但唯一约束必须兜住，不能靠概率
    let code = candidate;
    for (let i = 0; i < 5 && (await this.inviteCodeTaken(code, userId)); i++) {
      code = base + checksumOf(base + String(i));
    }
    await this.prisma.user.update({ where: { id: userId }, data: { inviteCode: code } });
    return code;
  }

  private async inviteCodeTaken(code: string, exceptUserId: string): Promise<boolean> {
    const holder = await this.prisma.user.findUnique({
      where: { inviteCode: code },
      select: { id: true },
    });
    return Boolean(holder && holder.id !== exceptUserId);
  }

  /**
   * 绑定邀请关系（注册后调用）。
   *
   * ⚠ 拒绝条件：空码、码不存在、自邀请、已被绑定、已付费。
   * **自邀请必须拒**：否则用户自己注册小号刷邀请积分，是最直接的资损路径。
   * **已绑定不覆盖**：覆盖会让先到的邀请人丢失已发放奖励的归属，对账无从归因。
   * **已付费不绑定**：否则用户先付款、后补邀请码，下一笔订单就能冒领「首次付费」奖励。
   */
  async bindInvite(params: { inviteCode: string; inviteeId: string }) {
    const code = params.inviteCode.trim().toUpperCase();
    if (!code) return { bound: false, reason: 'empty_code' };

    const outcome = await this.prisma.$transaction(async (tx) => {
      await lockUserRow(tx, params.inviteeId);

      const [inviter, existing, paidCount] = await Promise.all([
        tx.user.findUnique({
          where: { inviteCode: code },
          select: { id: true },
        }),
        tx.inviteRelation.findUnique({ where: { inviteeId: params.inviteeId } }),
        tx.order.count({
          where: {
            userId: params.inviteeId,
            status: { in: ['paid', 'partial_refunded', 'refunded'] },
          },
        }),
      ]);
      if (!inviter) return { bound: false as const, reason: 'code_not_found' };
      if (inviter.id === params.inviteeId) {
        return { bound: false as const, reason: 'self_invite' };
      }
      if (existing) return { bound: false as const, reason: 'already_bound' };
      if (paidCount > 0) return { bound: false as const, reason: 'already_paid' };

      try {
        const created = await tx.inviteRelation.create({
          data: {
            inviteCode: code,
            inviterId: inviter.id,
            inviteeId: params.inviteeId,
            rewardStatus: 'pending',
          },
        });
        return { bound: true as const, relationId: created.id };
      } catch (error) {
        // 并发绑定由 inviteeId 唯一约束裁决，重复请求按已绑定返回而不是抛 500。
        if (isUniqueViolation(error)) {
          return { bound: false as const, reason: 'already_bound' };
        }
        throw error;
      }
    });
    if (!outcome.bound) return outcome;

    // 规则为 register 时立即发放
    const rule = await this.getInviteRule();
    if (rule.configured && rule.valid && rule.triggerOn === 'register') {
      await this.grantInviteReward(outcome.relationId);
    }
    return outcome;
  }

  // ════════════════════════════════════════════════════════════════
  // 奖励发放
  // ════════════════════════════════════════════════════════════════

  /**
   * 发放邀请奖励。
   *
   * **幂等**：条件更新 rewardStatus 从 pending → granted，影响 0 行即已发过。
   * 支付回调会重复到达，没有这道闸就是重复发积分。
   */
  async grantInviteReward(relationId: string): Promise<{ granted: boolean; credits: number }> {
    const result = await this.prisma.$transaction(async (tx) => {
      const relation = await tx.inviteRelation.findUnique({ where: { id: relationId } });
      if (!relation || relation.rewardStatus !== 'pending') {
        return { granted: false, credits: 0 };
      }

      const rule = await tx.inviteRewardRule.findUnique({ where: { id: 'default' } });
      // 未配置或已关闭时不抢占 pending；规则重新开启后仍可补发。
      if (!rule || !rule.valid) return { granted: false, credits: 0 };

      // 条件更新是并发去重闸门。它与两笔积分发放处于同一事务：
      // 任一笔发放失败都会回滚为 pending，重复回调可以完整重试。
      const claimed = await tx.inviteRelation.updateMany({
        where: { id: relationId, rewardStatus: 'pending' },
        data: { rewardStatus: 'granted' },
      });
      if (claimed.count === 0) return { granted: false, credits: 0 };

      let total = 0;
      if (rule.inviterCredits > 0) {
        await this.credit.grant(
          {
            userId: relation.inviterId,
            credits: rule.inviterCredits,
            source: 'grant',
            reason: `邀请奖励 (${relation.inviteeId.slice(-6)})`,
            businessType: 'invite_reward',
            idempotencyKey: `invite:${relation.id}:inviter`,
          },
          tx,
        );
        total += rule.inviterCredits;
      }
      if (rule.inviteeCredits > 0) {
        await this.credit.grant(
          {
            userId: relation.inviteeId,
            credits: rule.inviteeCredits,
            source: 'grant',
            reason: '新用户邀请奖励',
            businessType: 'invite_reward',
            idempotencyKey: `invite:${relation.id}:invitee`,
          },
          tx,
        );
        total += rule.inviteeCredits;
      }
      return { granted: true, credits: total };
    });

    if (result.granted) {
      this.log.log(`邀请奖励已发放: 关系 ${relationId}, 合计 ${result.credits} 积分`);
    }
    return result;
  }

  /**
   * 补偿注册邀请奖励。
   *
   * 绑定关系与发奖之间存在进程崩溃 / 瞬时数据库故障窗口：关系已经 pending，
   * 但立即发放没有成功。调度器定期捞出 pending 关系并复用 grantInviteReward
   * 的 pending → granted CAS，已发放的不会被重复处理。
   */
  async retryPendingRegisterRewards(
    limit = 100,
  ): Promise<{ attempted: number; granted: number; failed: number }> {
    const rule = await this.getInviteRule();
    if (!rule.configured || !rule.valid || rule.triggerOn !== 'register') {
      return { attempted: 0, granted: 0, failed: 0 };
    }

    const take = Math.min(Math.max(Math.floor(Number(limit) || 100), 1), 500);
    const pending = await this.prisma.inviteRelation.findMany({
      where: { rewardStatus: 'pending' },
      select: { id: true },
      orderBy: { boundAt: 'asc' },
      take,
    });

    let granted = 0;
    let failed = 0;
    for (const relation of pending) {
      try {
        const result = await this.grantInviteReward(relation.id);
        if (result.granted) granted += 1;
      } catch (error) {
        failed += 1;
        this.log.warn(`邀请奖励补发失败 relation=${relation.id}: ${(error as Error).message}`);
      }
    }
    if (granted > 0 || failed > 0) {
      this.log.log(`邀请奖励补发: 待处理 ${pending.length}, 成功 ${granted}, 失败 ${failed}`);
    }
    return { attempted: pending.length, granted, failed };
  }

  /**
   * 支付成功后触发：首次付费的被邀请人，关系转 granted。
   *
   * 幂等由 `grantInviteReward` 的条件更新保证：支付回调重复到达时第二次直接返回。
   * 注意这里读关系不锁行 —— 关系只会 pending → granted 单向变化，不存在
   * 需要串行化的写竞争。
   */
  async onOrderPaid(userId: string): Promise<void> {
    const relation = await this.prisma.inviteRelation.findUnique({
      where: { inviteeId: userId },
    });
    if (!relation || relation.rewardStatus !== 'pending') return;

    const rule = await this.getInviteRule();
    if (!rule.configured || !rule.valid || rule.triggerOn !== 'first_pay') return;

    await this.grantInviteReward(relation.id);
  }

  // ════════════════════════════════════════════════════════════════
  // 查询
  // ════════════════════════════════════════════════════════════════

  /** 我的邀请数据（C 端 /invitations，支持 limit/offset 分页） */
  async myInvites(userId: string, options: { limit?: number; offset?: number } = {}) {
    const inviteCode = await this.ensureInviteCode(userId);
    const rule = await this.getInviteRule();
    const take = Math.min(Math.max(Number(options.limit) || 20, 1), 100);
    const skip = Math.max(Number(options.offset) || 0, 0);

    const [relations, total, granted, pending] = await Promise.all([
      this.prisma.inviteRelation.findMany({
        where: { inviterId: userId },
        orderBy: { boundAt: 'desc' },
        skip,
        take,
        include: { invitee: { select: { id: true, name: true, email: true, createdAt: true } } },
      }),
      this.prisma.inviteRelation.count({ where: { inviterId: userId } }),
      this.prisma.inviteRelation.count({ where: { inviterId: userId, rewardStatus: 'granted' } }),
      this.prisma.inviteRelation.count({ where: { inviterId: userId, rewardStatus: 'pending' } }),
    ]);

    // 累计收益 = 已发放关系数 × 邀请人奖励。pending 不计入 —— 未发放的不能算收益，
    // 否则用户看到「已赚 400」但积分账户里没有，是可被认定为虚假宣传的
    const earnedCredits = granted * rule.inviterCredits;

    return {
      inviteCode,
      rule,
      enabled:
        rule.configured && rule.valid && (rule.inviterCredits > 0 || rule.inviteeCredits > 0),
      metrics: {
        totalInvited: total,
        rewardedCount: granted,
        pendingCount: pending,
        earnedCredits,
        // 好友付费后可得的积分（按当前规则推算，规则可能调整，故标注为估算）
        pendingCredits: pending * rule.inviterCredits,
      },
      relations: relations.map((r) => ({
        id: r.id,
        boundAt: r.boundAt,
        rewardStatus: r.rewardStatus,
        inviteeName: maskName(r.invitee.name, r.invitee.email),
      })),
    };
  }

  /** 邀请关系列表（后台） */
  async listInvites(query: InviteListQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, query.pageSize ?? 20);
    const dateFilter =
      query.from || query.to
        ? {
            gte: query.from ? new Date(`${query.from}T00:00:00.000+08:00`) : undefined,
            lte: query.to ? new Date(`${query.to}T23:59:59.999+08:00`) : undefined,
          }
        : undefined;
    const where: Prisma.InviteRelationWhereInput = {
      ...(dateFilter ? { boundAt: dateFilter } : {}),
      ...(query.rewardStatus ? { rewardStatus: query.rewardStatus } : {}),
      ...(query.keyword
        ? {
            OR: [
              { inviteCode: { contains: query.keyword.toUpperCase() } },
              { inviter: { email: { contains: query.keyword } } },
              { invitee: { email: { contains: query.keyword } } },
            ],
          }
        : {}),
    };

    const [rows, total, stat] = await Promise.all([
      this.prisma.inviteRelation.findMany({
        where,
        orderBy: { boundAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          inviter: { select: { id: true, email: true, name: true } },
          invitee: { select: { id: true, email: true, name: true } },
        },
      }),
      this.prisma.inviteRelation.count({ where }),
      this.prisma.inviteRelation.groupBy({ by: ['rewardStatus'], _count: true }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        inviteCode: r.inviteCode,
        inviterEmail: r.inviter.email,
        inviterName: r.inviter.name,
        inviteeEmail: r.invitee.email,
        inviteeName: r.invitee.name,
        boundAt: r.boundAt,
        rewardStatus: r.rewardStatus,
      })),
      total,
      page,
      pageSize,
      summary: {
        pending: stat.find((s) => s.rewardStatus === 'pending')?._count ?? 0,
        granted: stat.find((s) => s.rewardStatus === 'granted')?._count ?? 0,
      },
    };
  }

  /** 手动补发邀请奖励（后台）。已发放或规则未开启时抛 409，不静默成功 */
  async grantInviteRewardById(id: string) {
    const r = await this.grantInviteReward(id);
    if (!r.granted) throw new AppError(40901, '该关系已发放过或规则未开启', 409);
    return r;
  }
}

/** 邀请码校验位：字符和模 100。纯防抄错用，不承担安全职责 */
function checksumOf(base: string): string {
  return (base.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % 100)
    .toString()
    .padStart(2, '0');
}

/** 邮箱打码：邀请列表属敏感信息，不在营销页明文展示 */
function maskName(name: string, email: string): string {
  const n = name?.trim();
  if (n && n.length > 1) return `${n.slice(0, 1)}***`;
  const at = email?.indexOf('@') ?? -1;
  if (at > 2) return `${email.slice(0, 2)}***${email.slice(at)}`;
  return '***';
}
