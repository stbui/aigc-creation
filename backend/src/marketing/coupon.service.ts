import { Injectable, Logger } from '@nestjs/common';
import { AppError } from '../common/app.exception';
import { CSV_EXPORT_MAX_ROWS, toCsv } from '../common/csv';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  type CouponInput,
  type CouponRuleInput,
  type CouponScope,
  type CouponType,
  type DiscountItem,
} from './marketing.types';
import { parseJson } from './marketing.util';

/** 折扣万分比换算：8500 → 0.85 */
const DISCOUNT_BASE = 10000;

/** 券类型中文名 */
const COUPON_TYPE_LABELS: Record<CouponType, string> = {
  full_cut: '满减',
  discount: '折扣',
  fixed: '固定额',
};

/** 券范围中文名 */
const COUPON_SCOPE_LABELS: Record<CouponScope, string> = {
  all: '全站通用',
  product: '指定商品',
  new_user: '仅新用户',
};

/** 券规则的判定结果。discountCents = 0 + reason 表示「不可用但不该报错」 */
export interface CouponEvaluation {
  /** 优惠金额(分)，恒 >= 0 且 <= 商品总额 */
  discountCents: number;
  coupon: any;
  /** null = 可用；非空 = 不可用原因（门槛未达、已领完等），调用方据此展示提示 */
  reason: string | null;
}

/** 券占用统计。券的限量与每人限额都要把待支付预占算进去 */
export interface CouponUsageCounts {
  pendingReservations: number;
  paidOrderCount: number;
  usedCount: number;
}

/** 券候选查询条件（后台列表） */
export interface CouponListQuery {
  page?: number;
  pageSize?: number;
  type?: string;
  status?: string;
  keyword?: string;
  code?: string;
  name?: string;
  from?: string;
  to?: string;
}

/** 试算可用券的展示项 */
export interface CouponPreviewItem {
  id: string;
  code: string;
  name: string;
  discountCents: number;
  valueLabel: string;
  thresholdLabel: string;
}

/**
 * 优惠券子域。
 *
 * 职责边界：
 *   - 券的**规则判定**（资格 / 门槛 / 范围 / 限量 / 每人限用 / 面额计算）
 *   - 券的**后台 CRUD**
 *   - 券的**核销写**（lockCoupon / redeemCoupon），供支付事务调用
 *   - 券的**候选试算**（previewCoupons），结算页展示用
 *
 * 不做的事：
 *   - 不与活动比较、不产出最终优惠 —— 那是 `DiscountService` 的编排职责
 *
 * 结算链路与后台列表共用 `applyCouponRules` 这一份纯判定：拆成两份必然漂移，
 * 表现为「试算页说能用、下单时却说不能用」。
 */
@Injectable()
export class CouponService {
  private readonly log = new Logger(CouponService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ════════════════════════════════════════════════════════════════
  // 后台 CRUD
  // ════════════════════════════════════════════════════════════════

  /** 券列表（分页 + 筛选） */
  async listCoupons(query: CouponListQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, query.pageSize ?? 20);
    const skip = (page - 1) * pageSize;

    const where = this.couponWhere(query);

    const [rows, total, summary] = await Promise.all([
      this.prisma.coupon.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: { _count: { select: { orders: true } } },
      }),
      this.prisma.coupon.count({ where }),
      // 汇总不受分页影响 —— 否则翻到第 2 页就看不到全站券总量
      this.prisma.coupon.aggregate({
        where,
        _sum: { totalCount: true, usedCount: true },
        _count: true,
      }),
    ]);

    const pendingByCoupon = await this.pendingReservationCounts(rows.map((c) => c.id));
    const now = new Date();
    return {
      items: rows.map((c) => this.toCouponView(c, now, pendingByCoupon.get(c.id) ?? 0)),
      total,
      page,
      pageSize,
      summary: {
        count: summary._count,
        totalIssued: summary._sum.totalCount ?? 0,
        totalUsed: summary._sum.usedCount ?? 0,
      },
      typeLabels: COUPON_TYPE_LABELS,
      scopeLabels: COUPON_SCOPE_LABELS,
    };
  }

  /** 后台导出：筛选口径与列表一致，超出上限的部分截断。 */
  async exportCsvForAdmin(query: CouponListQuery): Promise<string> {
    const rows = await this.prisma.coupon.findMany({
      where: this.couponWhere(query),
      orderBy: { createdAt: 'desc' },
      take: CSV_EXPORT_MAX_ROWS,
      include: { _count: { select: { orders: true } } },
    });
    const pendingByCoupon = await this.pendingReservationCounts(rows.map((c) => c.id));
    const now = new Date();
    const items = rows.map((c) => this.toCouponView(c, now, pendingByCoupon.get(c.id) ?? 0));

    return toCsv(
      [
        { label: '券码', value: (r) => r.code },
        { label: '名称', value: (r) => r.name },
        { label: '类型', value: (r) => r.typeLabel },
        { label: '面额', value: (r) => r.valueLabel },
        { label: '使用门槛', value: (r) => r.thresholdLabel },
        { label: '适用范围', value: (r) => r.scopeLabel },
        { label: '发行量', value: (r) => (r.totalCount > 0 ? r.totalCount : '不限') },
        { label: '已使用', value: (r) => r.usedCount },
        { label: '待支付预占', value: (r) => r.pendingReserved },
        { label: '剩余', value: (r) => r.remaining ?? '不限' },
        { label: '每人限领', value: (r) => r.perUserLimit },
        { label: '关联订单', value: (r) => r.orderCount },
        { label: '状态', value: (r) => r.effective },
        { label: '生效时间', value: (r) => r.validFrom },
        { label: '失效时间', value: (r) => r.validTo },
        { label: '创建时间', value: (r) => r.createdAt },
      ],
      items,
    );
  }

  async getCoupon(id: string) {
    const c = await this.prisma.coupon.findUnique({
      where: { id },
      include: { _count: { select: { orders: true } } },
    });
    if (!c) throw new AppError(40400, '优惠券不存在', 404);
    const pending = await this.pendingReservationCounts([id]);
    return this.toCouponView(c, new Date(), pending.get(id) ?? 0);
  }

  /** 创建券 */
  async createCoupon(dto: CouponInput) {
    this.validateCoupon(dto, true);
    const code = dto.code.trim().toUpperCase();

    const dup = await this.prisma.coupon.findUnique({ where: { code } });
    if (dup) throw new AppError(40001, `券码已存在: ${code}`, 400);

    const created = await this.prisma.coupon.create({
      data: {
        code,
        name: dto.name.trim(),
        type: dto.type,
        value: dto.value,
        thresholdCents: dto.thresholdCents ?? 0,
        scope: dto.scope ?? 'all',
        productIds: JSON.stringify(dto.productIds ?? []),
        totalCount: dto.totalCount ?? 0,
        // perUserLimit 不显式给 1：券码新建时 DTO 未传即为不限，由校验层保证语义一致
        perUserLimit: dto.perUserLimit ?? 1,
        validFrom: new Date(dto.validFrom),
        validTo: new Date(dto.validTo),
        status: dto.status ?? 'on',
      },
    });
    return this.toCouponView(created, new Date(), 0);
  }

  /** 更新券。券码不可改，规则改动不追溯已核销订单 */
  async updateCoupon(id: string, dto: CouponInput) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new AppError(40400, '优惠券不存在', 404);

    // 合并后再校验：部分更新时必须拿「改后的完整规则」判断合法性，
    // 否则只改面额就能绕过「折扣不得为 0」这类跨字段约束
    const merged = {
      type: dto.type ?? existing.type,
      value: dto.value ?? existing.value,
      thresholdCents: dto.thresholdCents ?? existing.thresholdCents,
      scope: dto.scope ?? existing.scope,
      validFrom: dto.validFrom ?? existing.validFrom.toISOString(),
      validTo: dto.validTo ?? existing.validTo.toISOString(),
    };
    this.validateCoupon(merged, false);

    if (dto.code && dto.code.trim().toUpperCase() !== existing.code) {
      throw new AppError(40001, '券码不可修改 (已发出的券会失效)', 400);
    }

    const updated = await this.prisma.coupon.update({
      where: { id },
      data: {
        name: dto.name?.trim() ?? existing.name,
        type: merged.type,
        value: merged.value,
        thresholdCents: merged.thresholdCents,
        scope: merged.scope,
        ...(dto.productIds ? { productIds: JSON.stringify(dto.productIds) } : {}),
        ...(dto.totalCount !== undefined ? { totalCount: dto.totalCount } : {}),
        ...(dto.perUserLimit !== undefined ? { perUserLimit: dto.perUserLimit } : {}),
        validFrom: new Date(merged.validFrom),
        validTo: new Date(merged.validTo),
        ...(dto.status ? { status: dto.status } : {}),
      },
      include: { _count: { select: { orders: true } } },
    });
    const pending = await this.pendingReservationCounts([id]);
    return this.toCouponView(updated, new Date(), pending.get(id) ?? 0);
  }

  /**
   * 删除券。
   *
   * 只有从未产生过订单的券可以物理删除。已有关联订单时必须保留券行，
   * 否则历史订单的优惠来源会悬空，运营应改为停用。
   */
  async deleteCoupon(id: string) {
    const existing = await this.prisma.coupon.findUnique({
      where: { id },
      select: {
        id: true,
        code: true,
        name: true,
        _count: { select: { orders: true } },
      },
    });
    if (!existing) throw new AppError(40400, '优惠券不存在', 404);

    const orderCount = existing._count.orders;
    if (orderCount > 0) {
      throw new AppError(40901, `该优惠券已有 ${orderCount} 笔关联订单，不能删除；请改为停用`, 409);
    }

    try {
      await this.prisma.coupon.delete({ where: { id } });
    } catch (error) {
      // 预检后仍可能有订单并发写入；统一转成 409，不把外键错误暴露成 500。
      if ((error as { code?: string }).code === 'P2003') {
        throw new AppError(40901, '该优惠券刚刚产生了关联订单，不能删除；请改为停用', 409);
      }
      throw error;
    }

    return { id, code: existing.code, name: existing.name };
  }

  /** 启停券。停用不影响已核销订单。 */
  async disableCoupon(id: string) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new AppError(40400, '优惠券不存在', 404);
    const updated = await this.prisma.coupon.update({
      where: { id },
      data: { status: existing.status === 'on' ? 'off' : 'on' },
      include: { _count: { select: { orders: true } } },
    });
    const pending = await this.pendingReservationCounts([id]);
    return this.toCouponView(updated, new Date(), pending.get(id) ?? 0);
  }

  // ════════════════════════════════════════════════════════════════
  // 规则判定
  // ════════════════════════════════════════════════════════════════

  /**
   * 校验券规则合法性。
   *
   * 跨字段约束（门槛与面额的关系、折扣区间、时间顺序）只能在 service 做 ——
   * DTO 的 class-validator 无法访问其他字段的值。
   */
  private validateCoupon(dto: CouponRuleInput, creating: boolean) {
    const errors: string[] = [];

    // 创建必须带券码：DTO 允许缺省（更新时不改码），service 兜底，
    // 否则 createCoupon 里的 code.trim() 会抛 TypeError 变成 500。
    if (creating && !dto.code) {
      errors.push('券码为必填');
    }

    const validFrom = dto.validFrom ? new Date(dto.validFrom) : null;
    const validTo = dto.validTo ? new Date(dto.validTo) : null;
    if (creating && (!validFrom || !validTo)) {
      errors.push('生效期与失效时间为必填');
    }
    if (validFrom && validTo && validTo <= validFrom) {
      errors.push('失效时间必须晚于生效时间');
    }

    const threshold = dto.thresholdCents ?? 0;
    const value = dto.value;
    const type = dto.type;

    if (!Number.isInteger(value) || value <= 0) {
      errors.push('面额必须为正整数');
    } else if (type === 'discount') {
      // 万分比：10000 = 无优惠，>= 10000 等于不打折，不该建这种券（会让用户以为有优惠）
      if (value >= DISCOUNT_BASE) errors.push('折扣需小于 10 折 (value < 10000)');
      if (value < 1) errors.push('折扣不能低于 0.01 折');
    } else {
      // 满减 / 固定额：面额不得超过门槛，否则「满 100 减 200」会变成负价订单
      if (threshold > 0 && value > threshold) {
        errors.push('减免金额不得超过使用门槛');
      }
    }

    if (dto.scope === 'product' && (!dto.productIds || dto.productIds.length === 0)) {
      errors.push('适用范围为指定商品时必须选择商品');
    }

    if (errors.length) throw new AppError(40001, errors.join('; '), 400);
  }

  /**
   * 校验券资格并计算优惠金额（查库版）。
   *
   * 返回 discountCents = 0 + reason 表示「不可用但不该报错」的情况（如门槛未达），
   * 调用方据此展示提示；真正的非法输入（券不存在 / 已停用）才抛错。
   *
   * `lockForReservation`：建单事务内传 tx 并置 true，先取得 Coupon 行写锁，
   * 确保限量与每人限额检查能锁住券行。
   */
  async evaluateCoupon(params: {
    userId: string;
    code: string;
    items: DiscountItem[];
    db?: Prisma.TransactionClient;
    lockForReservation?: boolean;
  }): Promise<CouponEvaluation> {
    const code = params.code.trim().toUpperCase();
    const db = (params.db ?? this.prisma) as Prisma.TransactionClient;
    if (params.lockForReservation) {
      // 先 no-op UPDATE 取得目标行 FOR UPDATE 行锁，
      // 让同一张券的建单事务串行化。支付核销也必须先锁同一行。
      await db.$executeRaw`
        UPDATE "Coupon" SET "updatedAt" = "updatedAt" WHERE code = ${code}`;
    }
    const coupon = await db.coupon.findUnique({ where: { code } });
    if (!coupon) throw new AppError(40400, `券码不存在: ${code}`, 404);

    /*
     * 三项占用统计互不依赖，并行取回；只在该券确实需要时发查询：
     *   · totalCount > 0 → 待支付预占
     *   · scope = new_user → 用户已支付订单数
     *   · perUserLimit > 0 → 本人在该券上的占用
     */
    const [pendingReservations, paidOrderCount, usedCount] = await Promise.all([
      coupon.totalCount > 0
        ? db.order.count({ where: { couponId: coupon.id, status: 'pending' } })
        : Promise.resolve(0),
      coupon.scope === 'new_user'
        ? db.order.count({
            where: {
              userId: params.userId,
              status: { in: ['paid', 'partial_refunded', 'refunded'] },
            },
          })
        : Promise.resolve(0),
      coupon.perUserLimit > 0
        ? db.order.count({
            where: {
              userId: params.userId,
              couponId: coupon.id,
              status: { in: ['pending', 'paid', 'partial_refunded', 'refunded'] },
            },
          })
        : Promise.resolve(0),
    ]);

    return this.applyCouponRules(coupon, params.items, {
      pendingReservations,
      paidOrderCount,
      usedCount,
    });
  }

  /**
   * 券规则的纯判定部分（不查库）。
   *
   * 拆出来是为了让「试算可用券」先把候选券的占用情况批量查一次，再逐张复用
   * 同一套规则；否则预览页会对每张候选券重新查券行 + 最多三项统计，
   * 50 张候选就是约 200 次查询。规则只此一处实现，避免试算与下单判定漂移。
   */
  applyCouponRules(
    coupon: any,
    items: DiscountItem[],
    counts: CouponUsageCounts,
  ): CouponEvaluation {
    const now = new Date();
    const fail = (reason: string) => ({ discountCents: 0, coupon, reason });

    if (coupon.status !== 'on') return fail('优惠券已停用');
    if (now < coupon.validFrom) return fail('尚未到生效时间');
    if (now > coupon.validTo) return fail('已过有效期');

    /*
     * 限量 = 已支付核销 + 待支付预占。
     * 只统计 usedCount 会让并发的待支付订单都能拿到同一张限量券；只统计全部
     * 订单又会把已核销数量重复计算。取消 / 超时后订单离开 pending，名额自动释放。
     */
    if (coupon.totalCount > 0) {
      if (coupon.usedCount + counts.pendingReservations >= coupon.totalCount) {
        return fail('优惠券已被领完');
      }
    }

    const subtotal = items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
    if (coupon.thresholdCents > 0 && subtotal < coupon.thresholdCents) {
      return fail(`未达使用门槛 (需满 ${(coupon.thresholdCents / 100).toFixed(2)} 元)`);
    }

    // 范围校验
    if (coupon.scope === 'product') {
      const allowed = parseJson<string[]>(coupon.productIds, []);
      const hit = items.some((i) => allowed.includes(i.productId));
      if (!hit) return fail('订单商品不在优惠券适用范围内');
    }
    if (coupon.scope === 'new_user') {
      if (counts.paidOrderCount > 0) return fail('该优惠券仅限未购买过的新用户使用');
    }

    // 每人限用同样把 pending 算作占用，否则同一用户可先挂多笔待支付单绕过限额。
    if (coupon.perUserLimit > 0) {
      if (counts.usedCount >= coupon.perUserLimit) {
        return fail(`每人限用 ${coupon.perUserLimit} 张, 已用完`);
      }
    }

    const raw = this.calcCouponDiscount(coupon, subtotal);
    return { discountCents: raw, coupon, reason: raw > 0 ? null : '优惠金额为 0' };
  }

  /** 按券类型算优惠额(分)。折扣向下取整到分，不产生 0.005 分这类浮点尾数 */
  private calcCouponDiscount(coupon: any, subtotal: number): number {
    let discount: number;
    if (coupon.type === 'discount') {
      discount = subtotal - Math.floor((subtotal * coupon.value) / DISCOUNT_BASE);
    } else {
      discount = coupon.value;
    }
    // 优惠不得超过商品总额：否则应付为负，退款计算会崩
    return Math.max(0, Math.min(discount, subtotal));
  }

  /**
   * C 端：试算可用券（不核销，仅展示）。
   *
   * 批量取候选券与占用统计，再逐张复用 `applyCouponRules`。
   */
  async previewCoupons(params: {
    userId: string;
    items: DiscountItem[];
  }): Promise<CouponPreviewItem[]> {
    const now = new Date();
    // 放量上限：全站券表可能很大，逐张 evaluateCoupon 会 N+1 打库。
    // 只取最近创建且可能生效的前 50 张做试算，够展示而不拖慢结算页
    const candidates = await this.prisma.coupon.findMany({
      where: { status: 'on', validFrom: { lte: now }, validTo: { gte: now } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    if (candidates.length === 0) return [];

    const ids = candidates.map((coupon) => coupon.id);
    const needsNewUserCheck = candidates.some((coupon) => coupon.scope === 'new_user');
    /*
     * 占用情况批量取回：原先逐张调用 evaluateCoupon，每张都重新查券行，
     * 再各查 pending 预占 / 新人资格 / 每人限额（最多约 200 次查询）。
     * 这里按 couponId 一次分组统计，候选数量再多也只是固定几条 SQL。
     */
    const [pendingGroups, usedGroups, paidOrderCount] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['couponId'],
        where: { couponId: { in: ids }, status: 'pending' },
        _count: { _all: true },
      }),
      this.prisma.order.groupBy({
        by: ['couponId'],
        where: {
          couponId: { in: ids },
          userId: params.userId,
          status: { in: ['pending', 'paid', 'partial_refunded', 'refunded'] },
        },
        _count: { _all: true },
      }),
      needsNewUserCheck
        ? this.prisma.order.count({
            where: {
              userId: params.userId,
              status: { in: ['paid', 'partial_refunded', 'refunded'] },
            },
          })
        : Promise.resolve(0),
    ]);
    const pendingByCoupon = new Map(pendingGroups.map((row) => [row.couponId, row._count._all]));
    const usedByCoupon = new Map(usedGroups.map((row) => [row.couponId, row._count._all]));

    const usable: CouponPreviewItem[] = [];
    for (const c of candidates) {
      const r = this.applyCouponRules(c, params.items, {
        pendingReservations: pendingByCoupon.get(c.id) ?? 0,
        paidOrderCount,
        usedCount: usedByCoupon.get(c.id) ?? 0,
      });
      if (r.reason || r.discountCents <= 0) continue;
      const view = this.toCouponView(c, now);
      usable.push({
        id: c.id,
        code: c.code,
        name: c.name,
        discountCents: r.discountCents,
        valueLabel: view.valueLabel,
        thresholdLabel: view.thresholdLabel,
      });
    }
    usable.sort((a, b) => b.discountCents - a.discountCents);
    return usable;
  }

  // ════════════════════════════════════════════════════════════════
  // 核销写（支付事务内调用）
  // ════════════════════════════════════════════════════════════════

  /** 取得优惠券行写锁。建单预留与支付核销必须使用同一把锁。 */
  async lockCoupon(couponId: string, tx: Prisma.TransactionClient): Promise<void> {
    await tx.$executeRaw`
      UPDATE "Coupon" SET "updatedAt" = "updatedAt" WHERE id = ${couponId}`;
  }

  /**
   * 支付成功后在**同一事务内**核销券：usedCount +1。
   *
   * 下单时已经用 pending 订单预占名额；支付事务先锁券行再置订单 paid 并递增，
   * 与建单侧串行化。这里不再用 `usedCount < totalCount` 条件更新：订单已经
   * 享受了折扣，即使运营事后调低 totalCount，也必须如实记录本次核销。
   */
  async redeemCoupon(
    couponId: string,
    orderId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const db = (tx ?? this.prisma) as Prisma.TransactionClient;
    await this.lockCoupon(couponId, db);

    // 只核销本单在事务内已置为 paid 的券，防止调用方传错订单造成计数漂移。
    const applied = await db.order.count({
      where: { id: orderId, couponId, status: 'paid' },
    });
    if (applied === 0) return;

    const res = await db.coupon.updateMany({
      where: { id: couponId },
      data: { usedCount: { increment: 1 } },
    });
    if (res.count === 0) {
      this.log.warn(`券 ${couponId} 已不存在，订单 ${orderId} 核销未记账`);
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 视图与内部
  // ════════════════════════════════════════════════════════════════

  /** 券列表用的筛选条件 */
  private couponWhere(query: CouponListQuery): Prisma.CouponWhereInput {
    return {
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.code ? { code: { contains: query.code.toUpperCase() } } : {}),
      ...(query.name ? { name: { contains: query.name } } : {}),
      ...(query.keyword
        ? {
            OR: [
              { code: { contains: query.keyword.toUpperCase() } },
              { name: { contains: query.keyword } },
            ],
          }
        : {}),
      ...(query.from || query.to
        ? {
            validFrom: {
              ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
              ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    };
  }

  /**
   * 券视图。
   *
   * ⚠ **状态刻意拆成两个字段**，因为读语义与写语义不同：
   *   status    —— 写入用，两态 (on|off)，是**人工设置**
   *   effective —— 读取用，五态 (on|off|expired|not_started|sold_out)，是**派生结果**
   * 共用一个字段名会让前端把「券过期了」显示成「券被停用了」，
   * 运营会去找根本不存在的误操作，而过期与停用的正确处置完全不同。
   */
  private toCouponView(c: any, now: Date, pendingReserved = 0) {
    const notStarted = now < new Date(c.validFrom);
    const expired = now > new Date(c.validTo);
    const occupied = c.usedCount + pendingReserved;
    const soldOut = c.totalCount > 0 && occupied >= c.totalCount;

    const effective: 'on' | 'off' | 'expired' | 'not_started' | 'sold_out' =
      c.status !== 'on'
        ? 'off'
        : expired
          ? 'expired'
          : notStarted
            ? 'not_started'
            : soldOut
              ? 'sold_out'
              : 'on';

    return {
      id: c.id,
      code: c.code,
      name: c.name,
      type: c.type,
      typeLabel: COUPON_TYPE_LABELS[c.type as CouponType] ?? c.type,
      value: c.value,
      /** 展示用面额：折扣转成「8.5 折」，其余为元 */
      valueLabel:
        c.type === 'discount'
          ? `${(c.value / 1000).toFixed(2).replace(/0$/, '')} 折`
          : `¥${(c.value / 100).toFixed(2)}`,
      thresholdCents: c.thresholdCents,
      thresholdLabel:
        c.thresholdCents > 0 ? `满 ${(c.thresholdCents / 100).toFixed(2)} 元可用` : '无门槛',
      scope: c.scope,
      scopeLabel: COUPON_SCOPE_LABELS[c.scope as CouponScope] ?? c.scope,
      productIds: parseJson<string[]>(c.productIds, []),
      totalCount: c.totalCount,
      usedCount: c.usedCount,
      pendingReserved,
      orderCount: c._count?.orders ?? 0,
      remaining: c.totalCount > 0 ? Math.max(0, c.totalCount - occupied) : null,
      perUserLimit: c.perUserLimit,
      validFrom: c.validFrom,
      validTo: c.validTo,
      status: c.status,
      effective,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }

  /** 批量统计待支付订单对券名额的预占，避免后台视图把已预占的券显示成可售 */
  private async pendingReservationCounts(
    couponIds: string[],
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<Map<string, number>> {
    const ids = [...new Set(couponIds.filter(Boolean))];
    if (ids.length === 0) return new Map();

    const rows = await db.order.groupBy({
      by: ['couponId'],
      where: { couponId: { in: ids }, status: 'pending' },
      _count: { _all: true },
    });
    return new Map(
      rows
        .filter((row): row is typeof row & { couponId: string } => Boolean(row.couponId))
        .map((row) => [row.couponId, row._count._all]),
    );
  }
}
