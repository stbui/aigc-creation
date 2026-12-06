import { Injectable } from '@nestjs/common';
import { AppError } from '../common/app.exception';
import { CreditService } from '../credits/credit.service';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CheckinRuleInput } from './marketing.types';
import { isUniqueViolation, parseJson } from './marketing.util';

/** 签到记录列表查询条件（后台） */
export interface CheckinListQuery {
  page?: number;
  pageSize?: number;
  userId?: string;
  email?: string;
  from?: string;
  to?: string;
}

/** 签到规则的解析形态。库内 bonusRules 是 JSON 字符串 */
interface CheckinRule {
  baseCredits: number;
  bonusRules: Array<{ day: number; bonus: number }>;
  maxStreak: number;
  dailyCap: number;
  enabled: boolean;
}

/**
 * 签到子域。
 *
 * 职责边界：
 *   - 签到规则读写与合法性校验
 *   - 连签天数计算（今天没签不算断）
 *   - 签到执行与积分发放（同一事务 + 唯一约束幂等）
 *
 * **为什么积分与记录必须同事务**：只落记录不发分会把当日签到永久锁死，
 * 重试只能得到 alreadyCheckedIn，积分永远补不回来。
 */
@Injectable()
export class CheckinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credit: CreditService,
  ) {}

  async getCheckinRule() {
    const row = await this.prisma.checkinRule.findUnique({ where: { id: 'default' } });
    return {
      baseCredits: row?.baseCredits ?? 5,
      bonusRules: parseJson<Array<{ day: number; bonus: number }>>(row?.bonusRules ?? '[]', []),
      maxStreak: row?.maxStreak ?? 0,
      dailyCap: row?.dailyCap ?? 0,
      enabled: row?.enabled ?? true,
      updatedAt: row?.updatedAt ?? null,
      configured: Boolean(row),
    };
  }

  async updateCheckinRule(dto: CheckinRuleInput) {
    this.validateCheckinRule(dto);

    // 同一 day 不允许配置多次。静默取最大值会让后台看到的规则与实际发分不一致。
    const bonusByDay = new Map<number, number>();
    for (const b of dto.bonusRules) {
      if (bonusByDay.has(b.day)) {
        throw new AppError(40001, `连续签到第 ${b.day} 天重复配置`, 400);
      }
      bonusByDay.set(b.day, b.bonus);
    }
    const bonusRules = [...bonusByDay.entries()]
      .map(([day, bonus]) => ({ day, bonus }))
      .sort((a, b) => a.day - b.day);

    await this.prisma.checkinRule.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        baseCredits: dto.baseCredits,
        bonusRules: JSON.stringify(bonusRules),
        maxStreak: dto.maxStreak ?? 0,
        dailyCap: dto.dailyCap ?? 0,
        enabled: dto.enabled ?? true,
      },
      update: {
        baseCredits: dto.baseCredits,
        bonusRules: JSON.stringify(bonusRules),
        maxStreak: dto.maxStreak ?? 0,
        dailyCap: dto.dailyCap ?? 0,
        enabled: dto.enabled ?? true,
      },
    });
    return this.getCheckinRule();
  }

  /** service 层兜底校验：即使绕过 DTO（脚本 / 内部调用）也不能写入非法规则。 */
  private validateCheckinRule(dto: CheckinRuleInput): void {
    if (!dto || typeof dto !== 'object') {
      throw new AppError(40001, '签到规则格式不正确', 400);
    }
    if (!Number.isInteger(dto.baseCredits) || dto.baseCredits < 0) {
      throw new AppError(40001, '基础积分必须是非负整数', 400);
    }
    if (dto.maxStreak !== undefined && (!Number.isInteger(dto.maxStreak) || dto.maxStreak < 0)) {
      throw new AppError(40001, '连续签到上限必须是非负整数', 400);
    }
    if (dto.dailyCap !== undefined && (!Number.isInteger(dto.dailyCap) || dto.dailyCap < 0)) {
      throw new AppError(40001, '每日积分上限必须是非负整数', 400);
    }
    if (dto.enabled !== undefined && typeof dto.enabled !== 'boolean') {
      throw new AppError(40001, '签到启用状态必须是布尔值', 400);
    }
    if (dto.bonusRules !== undefined && !Array.isArray(dto.bonusRules)) {
      throw new AppError(40001, '签到加成必须是数组', 400);
    }
    for (const bonus of dto.bonusRules ?? []) {
      if (!Number.isInteger(bonus?.day) || bonus.day <= 0) {
        throw new AppError(40001, '加成天数必须是正整数', 400);
      }
      if (!Number.isInteger(bonus?.bonus) || bonus.bonus < 0) {
        throw new AppError(40001, '加成积分必须是非负整数', 400);
      }
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 连签计算
  // ════════════════════════════════════════════════════════════════

  /** 本地日期 YYYY-MM-DD。用本地时区而非 UTC：签到是「用户所在地的今天」 */
  private localDay(d = new Date()): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /** 有效连签天数 = min(真实连续天数, maxStreak)；0 表示不封顶 */
  private capStreak(streak: number, maxStreak: number): number {
    return maxStreak > 0 ? Math.min(streak, maxStreak) : streak;
  }

  /**
   * 计算当前连续签到天数。
   *
   * 从今天往前数连续存在的签到日。**今天没签不算断** —— 断签要到明天才成立，
   * 否则用户白天没来得及签，界面就显示「已断签 1 天」，属误报。
   */
  private async calcStreak(userId: string, maxStreak = 0): Promise<number> {
    const records = await this.prisma.checkinRecord.findMany({
      where: { userId },
      orderBy: { day: 'desc' },
      // 达到 maxStreak 后无需继续加载更早历史，避免长签到用户无界扫描。
      take: maxStreak > 0 ? Math.max(1, maxStreak) : 400,
      select: { day: true },
    });
    if (records.length === 0) return 0;

    const days = new Set(records.map((r) => r.day));
    const cursor = new Date();
    // 今天未签 → 从昨天开始数
    if (!days.has(this.localDay(cursor))) cursor.setDate(cursor.getDate() - 1);

    let streak = 0;
    while (days.has(this.localDay(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      if (maxStreak > 0 ? streak >= maxStreak : streak >= 400) break;
    }
    return this.capStreak(streak, maxStreak);
  }

  private calcCheckinCredits(rule: CheckinRule, streak: number): number {
    const bonus = rule.bonusRules.find((b) => b.day === streak)?.bonus ?? 0;
    let total = rule.baseCredits + bonus;
    if (rule.dailyCap > 0) total = Math.min(total, rule.dailyCap);
    return total;
  }

  private forecast(
    rule: CheckinRule,
    currentStreak: number,
    checkedDay: string | null,
    days: number,
  ) {
    const out: Array<{ day: string; streak: number; credits: number }> = [];
    // 今天已签 → 从明天起算；未签 → 今天算第 currentStreak+1 天
    const cursor = new Date();
    if (checkedDay) cursor.setDate(cursor.getDate() + 1);
    let streak = checkedDay
      ? this.capStreak(currentStreak, rule.maxStreak)
      : this.capStreak(currentStreak + 1, rule.maxStreak);

    for (let i = 0; i < days; i++) {
      out.push({
        day: this.localDay(cursor),
        streak,
        credits: this.calcCheckinCredits(rule, streak),
      });
      cursor.setDate(cursor.getDate() + 1);
      streak = this.capStreak(streak + 1, rule.maxStreak);
    }
    return out;
  }

  // ════════════════════════════════════════════════════════════════
  // 状态与执行
  // ════════════════════════════════════════════════════════════════

  /** 签到状态（今日是否已签 + 可得积分） */
  async checkinStatus(userId: string) {
    const rule = await this.getCheckinRule();
    const today = this.localDay();
    const done = await this.prisma.checkinRecord.findUnique({
      where: { userId_day: { userId, day: today } },
    });
    const streak = await this.calcStreak(userId, rule.maxStreak);
    const nextStreak = done ? streak : this.capStreak(streak + 1, rule.maxStreak);
    const preview = this.calcCheckinCredits(rule, nextStreak);

    return {
      rule,
      today,
      checkedIn: Boolean(done),
      todayCredits: done?.credits ?? 0,
      streak,
      nextStreak,
      nextCredits: done ? 0 : preview,
      /** 未来 7 天逐日可得，让用户看清连签路线 */
      forecast: this.forecast(rule, streak, done ? today : null, 7),
      serverNow: new Date().toISOString(),
    };
  }

  /**
   * 执行签到。
   *
   * **幂等**：(userId, day) 唯一约束兜底。并发双击时第二个请求走 P2002 分支返回
   * 已有结果，而不是报错 —— 用户看到「签到成功」比看到 500 好。
   */
  async checkin(userId: string) {
    const rule = await this.getCheckinRule();
    if (!rule.enabled) throw new AppError(40001, '签到功能未开启', 400);

    const today = this.localDay();
    const existing = await this.prisma.checkinRecord.findUnique({
      where: { userId_day: { userId, day: today } },
    });
    if (existing) {
      return {
        alreadyCheckedIn: true,
        credits: existing.credits,
        streak: existing.streak,
        record: existing,
      };
    }

    const currentStreak = await this.calcStreak(userId, rule.maxStreak);
    const streak = this.capStreak(currentStreak + 1, rule.maxStreak);
    const credits = this.calcCheckinCredits(rule, streak);

    try {
      // 记录与积分必须同事务：只落记录不发分会把当日签到永久锁死，
      // 重试只能得到 alreadyCheckedIn，积分永远补不回来。
      const record = await this.prisma.$transaction(async (tx) => {
        const created = await tx.checkinRecord.create({
          data: { userId, day: today, credits, streak },
        });
        if (credits > 0) {
          await this.credit.grant(
            {
              userId,
              credits,
              source: 'grant',
              reason: `每日签到 (连续 ${streak} 天)`,
              businessType: 'checkin_streak',
              idempotencyKey: `checkin:${userId}:${today}`,
            },
            tx,
          );
        }
        return created;
      });
      return { alreadyCheckedIn: false, credits, streak, record };
    } catch (e: any) {
      // 唯一约束冲突 = 并发下另一请求已写入
      if (isUniqueViolation(e)) {
        const again = await this.prisma.checkinRecord.findUnique({
          where: { userId_day: { userId, day: today } },
        });
        if (again) {
          return {
            alreadyCheckedIn: true,
            credits: again.credits,
            streak: again.streak,
            record: again,
          };
        }
      }
      throw e;
    }
  }

  /** 签到记录（后台 / 用户） */
  async listCheckins(query: CheckinListQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, query.pageSize ?? 20);
    const dayFilter = query.from || query.to ? { gte: query.from, lte: query.to } : undefined;
    const where: Prisma.CheckinRecordWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.email ? { user: { email: query.email } } : {}),
      ...(dayFilter ? { day: dayFilter } : {}),
    };

    const [rows, total, stat] = await Promise.all([
      this.prisma.checkinRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { email: true, name: true } } },
      }),
      this.prisma.checkinRecord.count({ where }),
      this.prisma.checkinRecord.aggregate({ where, _sum: { credits: true }, _count: true }),
    ]);

    return {
      items: rows.map((r) => ({
        id: r.id,
        userEmail: r.user.email,
        userName: r.user.name,
        day: r.day,
        credits: r.credits,
        streak: r.streak,
        createdAt: r.createdAt,
      })),
      total,
      page,
      pageSize,
      summary: { count: stat._count, creditsIssued: stat._sum.credits ?? 0 },
    };
  }
}
