import { Injectable, Logger } from '@nestjs/common';
import { AppError } from '../common/app.exception';
import { CSV_EXPORT_MAX_ROWS, toCsv } from '../common/csv';
import { getCapability } from '../capabilities/capability.registry';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  type CampaignInput,
  type CampaignPayloadInput,
  type CampaignRuleInput,
  type CampaignStatus,
  type CampaignType,
  type DiscountItem,
} from './marketing.types';
import { audienceMatches, isNewUser, parseJson } from './marketing.util';

/** 活动类型中文名 */
const CAMPAIGN_TYPE_LABELS: Record<CampaignType, string> = {
  limited_price: '限时价',
  limited_free: '限时免费',
  popup: '弹窗位',
};

/** 活动状态中文名 */
const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: '草稿',
  active: '进行中',
  ended: '已结束',
  off: '已下线',
};

/** 活动候选查询条件（后台列表） */
export interface CampaignListQuery {
  page?: number;
  pageSize?: number;
  type?: string;
  status?: string;
  effective?: string;
  keyword?: string;
  from?: string;
  to?: string;
}

/** 参与结算对比的限时价活动。discount 为它对整单的优惠额 */
export interface CampaignDiscount {
  id: string;
  discount: number;
  name: string;
  snapshot: Record<string, unknown>;
}

/**
 * 限时活动子域。
 *
 * 职责边界：
 *   - 活动的**后台 CRUD**（含上线前的可执行性校验）
 *   - 活动的**生效查询**（当前弹窗位 / 落地页进行中活动）
 *   - 活动的**结算侧计算**（限时价对整单的优惠额）
 *
 * 不做的事：
 *   - 不比对券、不决定最终优惠 —— 编排在 `DiscountService`
 *   - 不写 Order / BillingOrder
 *
 * 限时价从不写 `Product.priceCents`：到期只改 status，天然恢复原价。
 * 若改成落表，`expireCampaigns` 就要补还原逻辑，漏一条就是永久错误价。
 */
@Injectable()
export class CampaignService {
  private readonly log = new Logger(CampaignService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ════════════════════════════════════════════════════════════════
  // 后台 CRUD
  // ════════════════════════════════════════════════════════════════

  async listCampaigns(query: CampaignListQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, query.pageSize ?? 20);
    const skip = (page - 1) * pageSize;

    const where = this.campaignWhere(query);
    const now = new Date();

    const [rows, total, activeCount] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: { _count: { select: { orders: true } } },
      }),
      this.prisma.campaign.count({ where }),
      // 进行中数量单独算：它取决于**当前时间**而非 status 字段，列表页要如实反映
      this.prisma.campaign.count({
        where: { status: 'active', startAt: { lte: now }, endAt: { gte: now } },
      }),
    ]);

    /*
     * 限时免费活动不走 Order.campaignId，而是把活动 id 写进 BillingOrder.promotionId。
     * 只数订单会让「已被大量使用过的免费活动」显示可删除，删完 0 积分账单归因悬空。
     */
    const billingRows =
      rows.length > 0
        ? await this.prisma.billingOrder.groupBy({
            by: ['promotionId'],
            where: { promotionId: { in: rows.map((c) => c.id) } },
            _count: { _all: true },
          })
        : [];
    const billingByCampaign = new Map(
      billingRows.map((r) => [r.promotionId, r._count._all] as const),
    );

    return {
      items: rows.map((c) => this.toCampaignView(c, now, billingByCampaign.get(c.id) ?? 0)),
      total,
      page,
      pageSize,
      summary: { count: total, liveNow: activeCount },
      typeLabels: CAMPAIGN_TYPE_LABELS,
      statusLabels: CAMPAIGN_STATUS_LABELS,
    };
  }

  /** 后台导出：筛选口径与列表一致，超出上限的部分截断。 */
  async exportCsvForAdmin(query: CampaignListQuery): Promise<string> {
    const rows = await this.prisma.campaign.findMany({
      where: this.campaignWhere(query),
      orderBy: { createdAt: 'desc' },
      take: CSV_EXPORT_MAX_ROWS,
      include: { _count: { select: { orders: true } } },
    });
    const billingRows =
      rows.length > 0
        ? await this.prisma.billingOrder.groupBy({
            by: ['promotionId'],
            where: { promotionId: { in: rows.map((c) => c.id) } },
            _count: { _all: true },
          })
        : [];
    const billingByCampaign = new Map(
      billingRows.map((r) => [r.promotionId, r._count._all] as const),
    );
    const now = new Date();
    const items = rows.map((c) => this.toCampaignView(c, now, billingByCampaign.get(c.id) ?? 0));

    return toCsv(
      [
        { label: '活动名称', value: (r) => r.name },
        { label: '类型', value: (r) => r.typeLabel },
        { label: '生效态', value: (r) => r.effective },
        { label: '人工状态', value: (r) => r.statusLabel },
        { label: '开始时间', value: (r) => r.startAt },
        { label: '结束时间', value: (r) => r.endAt },
        { label: '关联订单', value: (r) => r.orderCount },
        { label: '关联账单', value: (r) => r.billingCount },
        { label: '活动配置', value: (r) => JSON.stringify(r.payload) },
        { label: '投放人群', value: (r) => JSON.stringify(r.audience) },
        { label: '创建时间', value: (r) => r.createdAt },
      ],
      items,
    );
  }

  async createCampaign(dto: CampaignInput) {
    this.validateCampaign(dto);
    // 直接以 active 落库等同于立即投放，配置不可执行时不能静默上线
    if ((dto.status ?? 'draft') === 'active') await this.assertCampaignExecutable(dto);
    const created = await this.prisma.campaign.create({
      data: {
        name: dto.name.trim(),
        type: dto.type,
        payload: JSON.stringify(dto.payload ?? {}),
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
        status: dto.status ?? 'draft',
        audience: JSON.stringify(dto.onlyNewUsers ? { onlyNewUsers: true } : {}),
      },
    });
    return this.toCampaignView(created, new Date());
  }

  async updateCampaign(id: string, dto: CampaignInput) {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new AppError(40400, '活动不存在', 404);

    const merged = {
      type: dto.type ?? existing.type,
      startAt: dto.startAt ?? existing.startAt.toISOString(),
      endAt: dto.endAt ?? existing.endAt.toISOString(),
      payload: dto.payload ?? parseJson<CampaignPayloadInput>(existing.payload, {}),
    };
    this.validateCampaign(merged);
    if ((dto.status ?? existing.status) === 'active') {
      await this.assertCampaignExecutable({ type: merged.type, payload: merged.payload });
    }

    const updated = await this.prisma.campaign.update({
      where: { id },
      data: {
        name: dto.name?.trim() ?? existing.name,
        type: merged.type,
        ...(dto.payload ? { payload: JSON.stringify(dto.payload) } : {}),
        startAt: new Date(merged.startAt),
        endAt: new Date(merged.endAt),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.onlyNewUsers !== undefined
          ? { audience: JSON.stringify(dto.onlyNewUsers ? { onlyNewUsers: true } : {}) }
          : {}),
      },
    });
    return this.toCampaignView(updated, new Date());
  }

  /**
   * 启停切换：active → off（下线），其余 draft / ended / off → active（上线）。
   *
   * 旧实现是「off ↔ 非 off 一律 off」的翻转：草稿活动点「下线」要先变 off，
   * 再点一次才投放；已过期的活动「上线」后 C 端按时间窗仍然不展示，
   * 下一轮调度又把它打回 ended —— toast 说「状态已切换」，实际什么都没发生。
   */
  async toggleCampaign(id: string) {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new AppError(40400, '活动不存在', 404);
    const next = existing.status === 'active' ? 'off' : 'active';

    if (next === 'active') {
      if (existing.endAt.getTime() <= Date.now()) {
        throw new AppError(40001, '活动结束时间已过，请先在编辑里延长活动周期再上线', 400);
      }
      await this.assertCampaignExecutable({
        type: existing.type,
        payload: parseJson<CampaignPayloadInput>(existing.payload, {}),
      });
    }

    const updated = await this.prisma.campaign.update({
      where: { id },
      data: { status: next },
    });
    return this.toCampaignView(updated, new Date());
  }

  /**
   * 删除活动。
   *
   * `Order.campaignId` 是 RESTRICT 外键：已经有订单使用过该活动的优惠时，
   * 物理删除会让历史订单无法追溯优惠来源，因此只允许删除从未产生订单的活动。
   * 有关联订单时给出可执行提示——改为下线，保住历史对账链路。
   */
  async deleteCampaign(id: string) {
    const existing = await this.prisma.campaign.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        _count: { select: { orders: true } },
      },
    });
    if (!existing) throw new AppError(40400, '活动不存在', 404);

    const orderCount = existing._count.orders;
    // 限时免费不写 Order.campaignId，只把活动 id 落在 BillingOrder.promotionId 上
    const billingCount = await this.prisma.billingOrder.count({
      where: { promotionId: id },
    });
    if (orderCount + billingCount > 0) {
      const parts = [
        orderCount > 0 ? `${orderCount} 笔关联订单` : '',
        billingCount > 0 ? `${billingCount} 笔限时免费账单` : '',
      ]
        .filter(Boolean)
        .join('、');
      throw new AppError(40901, `该活动已有 ${parts}，不能删除；请改为下线`, 409);
    }

    try {
      await this.prisma.campaign.delete({ where: { id } });
    } catch (error) {
      // 预检后仍可能有订单并发写入；统一转成 409，不把外键错误暴露成 500。
      if ((error as { code?: string }).code === 'P2003') {
        throw new AppError(40901, '该活动刚刚产生了关联订单，不能删除；请改为下线', 409);
      }
      throw error;
    }

    return { id, name: existing.name };
  }

  private validateCampaign(dto: CampaignRuleInput) {
    const errors: string[] = [];
    const start = new Date(dto.startAt);
    const end = new Date(dto.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      errors.push('活动时间格式非法');
    } else if (end <= start) {
      errors.push('结束时间必须晚于开始时间');
    }

    // payload 必须与 type 匹配：建一个没有 productId 的限时价活动，
    // 上线后结算时才发现没价格可覆盖，此时已对外投放
    const payload: CampaignPayloadInput = dto.payload ?? {};
    if (dto.type === 'limited_price') {
      if (!payload.productId) errors.push('限时价活动必须指定商品');
      if (!Number.isInteger(payload.priceCents) || payload.priceCents < 0) {
        errors.push('限时价活动必须指定活动价(分)');
      }
    } else if (dto.type === 'limited_free') {
      if (!Array.isArray(payload.capabilityIds) || payload.capabilityIds.length === 0) {
        errors.push('限时免费活动必须指定能力');
      }
    } else if (dto.type === 'popup') {
      if (!payload.title) errors.push('弹窗活动必须填写标题');
      // 外链会引入钓鱼与合规风险，站内相对路径之外一律拒绝。
      // `//host` 是协议相对地址，以 / 开头却会跳站外，C 端只能静默兜底。
      if (payload.ctaUrl && (!payload.ctaUrl.startsWith('/') || payload.ctaUrl.startsWith('//'))) {
        errors.push('弹窗按钮仅支持站内相对路径（不接受 // 开头的站外地址）');
      }
    }

    if (errors.length) throw new AppError(40001, errors.join('; '), 400);
  }

  /**
   * 上线前的可执行性校验。字段齐全 ≠ 活动能生效：商品不存在 / 已下架、
   * 活动价不低于原价、能力 id 拼错，C 端 `activeCampaigns` 与结算链路都会
   * 静默跳过，后台却显示「进行中」。这类配置必须在投放前拦下来。
   *
   * 只在「落库即为 active」或「切到 active」时执行，草稿 / 已下线仍可自由编辑，
   * 免得运营连修正历史配置都保存不了。
   */
  private async assertCampaignExecutable(dto: {
    type?: string;
    payload?: CampaignPayloadInput;
  }): Promise<void> {
    const payload: CampaignPayloadInput = dto.payload ?? {};
    if (dto.type === 'limited_price') {
      const productId = String(payload.productId ?? '');
      const product = await this.prisma.product.findUnique({
        where: { id: productId },
        select: { priceCents: true, status: true },
      });
      if (!product) {
        throw new AppError(40001, `目标商品不存在（${productId}），活动上线后不会生效`, 400);
      }
      if (product.status !== 'active') {
        throw new AppError(
          40001,
          `目标商品当前为「${product.status}」，活动上线后不会生效；请先上架商品`,
          400,
        );
      }
      const priceCents = payload.priceCents;
      if (typeof priceCents !== 'number' || priceCents >= product.priceCents) {
        throw new AppError(
          40001,
          `活动价必须低于商品原价（¥${(product.priceCents / 100).toFixed(2)}），否则 C 端不会展示`,
          400,
        );
      }
    } else if (dto.type === 'limited_free') {
      const ids = Array.isArray(payload.capabilityIds) ? payload.capabilityIds.map(String) : [];
      const unknown = ids.filter((id) => !getCapability(id));
      if (unknown.length > 0) {
        throw new AppError(40001, `未知能力 ID：${unknown.join(', ')}`, 400);
      }
    }
  }

  // ════════════════════════════════════════════════════════════════
  // 生效查询（C 端）
  // ════════════════════════════════════════════════════════════════

  /**
   * 找出当前对指定商品生效的限时价活动。
   *
   * 多个限时价同时命中同一商品时取**最低价** —— 与券的「不叠加取更优」同一取向。
   * 商品只查一次（此前在循环内查，同商品多活动时会重复打库）。
   */
  async findLimitedPriceCampaign(
    productId: string,
    db: Prisma.TransactionClient | PrismaService = this.prisma,
    userId?: string,
  ): Promise<{ id: string; priceCents: number; campaignName: string } | null> {
    const now = new Date();

    // 商品不可售时一律不生效：下架商品不该再被活动拉回可购买状态
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { priceCents: true, status: true },
    });
    if (!product || product.status !== 'active') return null;

    const rows = await db.campaign.findMany({
      where: {
        type: 'limited_price',
        status: 'active',
        startAt: { lte: now },
        endAt: { gte: now },
      },
    });

    let best: { id: string; priceCents: number; campaignName: string } | null = null;
    const eligibleNewUser = userId ? await isNewUser(userId, db) : null;
    for (const c of rows) {
      if (!audienceMatches(c.audience, eligibleNewUser)) continue;
      const payload = parseJson<{ productId?: string; priceCents?: number }>(c.payload, {});
      if (payload.productId !== productId || !Number.isInteger(payload.priceCents)) continue;

      // 活动价高于原价时按原价计 —— 名为「限时优惠」却更贵是配置错误，
      // 不能让它变成涨价（这里夹到原价而不是报错，结算链路不因配置错误中断）
      const price = Math.min(payload.priceCents as number, product.priceCents);
      if (!best || price < best.priceCents) {
        best = { id: c.id, priceCents: price, campaignName: c.name };
      }
    }
    return best;
  }

  /** 当前生效的弹窗活动（C 端游客新人弹窗 / 落地页弹窗位） */
  async activePopupCampaign(userId?: string): Promise<{
    id: string;
    title: string;
    body: string;
    ctaText: string;
    ctaUrl: string;
    startAt: string;
    endAt: string;
    /** 服务端当前时间戳 —— 前端倒计时基准，不得本地自减 */
    serverNow: string;
  } | null> {
    const now = new Date();
    const rows = await this.prisma.campaign.findMany({
      where: { type: 'popup', status: 'active', startAt: { lte: now }, endAt: { gte: now } },
      orderBy: { startAt: 'desc' },
    });

    let newUser: boolean | null = null;
    for (const c of rows) {
      const audience = parseJson<{ onlyNewUsers?: boolean }>(c.audience, {});
      if (audience.onlyNewUsers && userId) {
        if (newUser === null) newUser = await isNewUser(userId, this.prisma);
        if (!newUser) continue; // 已购用户不属新客，跳过该活动
      }
      const payload = parseJson<{
        title?: string;
        body?: string;
        ctaText?: string;
        ctaUrl?: string;
      }>(c.payload, {});
      return {
        id: c.id,
        title: payload.title ?? c.name,
        body: payload.body ?? '',
        ctaText: payload.ctaText ?? '立即查看',
        ctaUrl: payload.ctaUrl ?? '/packages',
        startAt: c.startAt.toISOString(),
        endAt: c.endAt.toISOString(),
        serverNow: now.toISOString(),
      };
    }
    return null;
  }

  /**
   * 进行中的促销活动（C 端落地页「限时活动」页签）。
   *
   * 只回两种真正影响价格的类型：
   *   - `limited_price` —— 带上目标商品与**实际生效的活动价**（取与原价的较小值，
   *     与 `findLimitedPriceCampaign` 同一口径，不在展示层另算一套）
   *   - `limited_free`  —— 带上免费覆盖的能力 id
   *
   * 商品已下架、或活动价并不低于原价的，一律不展示：对外宣传一个点进去
   * 并不存在的优惠，比不展示更糟。`popup` 走 `activePopupCampaign`（带人群定向），
   * 不进这个列表 —— 弹窗位不是「套餐区的一个页签」。
   */
  async activeCampaigns(userId?: string): Promise<
    Array<{
      id: string;
      name: string;
      type: 'limited_price' | 'limited_free';
      startAt: string;
      endAt: string;
      product?: { id: string; sku: string; name: string; priceCents: number };
      priceCents?: number;
      capabilityIds?: string[];
      /** 定向新客活动：匿名展示时必须标注，不能承诺「0 积分」 */
      onlyNewUsers?: boolean;
    }>
  > {
    const now = new Date();
    const rows = await this.prisma.campaign.findMany({
      where: {
        type: { in: ['limited_price', 'limited_free'] },
        status: 'active',
        startAt: { lte: now },
        endAt: { gte: now },
      },
      orderBy: { startAt: 'asc' },
    });
    if (rows.length === 0) return [];

    const eligibleNewUser = userId ? await isNewUser(userId, this.prisma) : null;

    const productIds = rows
      .map((c) => parseJson<{ productId?: string }>(c.payload, {}).productId)
      .filter((id): id is string => Boolean(id));
    const products =
      productIds.length > 0
        ? await this.prisma.product.findMany({
            where: { id: { in: productIds }, status: 'active' },
            select: { id: true, sku: true, name: true, priceCents: true },
          })
        : [];
    const productById = new Map(products.map((p) => [p.id, p]));

    const out: Array<{
      id: string;
      name: string;
      type: 'limited_price' | 'limited_free';
      startAt: string;
      endAt: string;
      product?: { id: string; sku: string; name: string; priceCents: number };
      priceCents?: number;
      capabilityIds?: string[];
      /** 定向新客活动：匿名展示时必须标注，不能承诺「0 积分」 */
      onlyNewUsers?: boolean;
    }> = [];

    for (const c of rows) {
      // 匿名访问保留「仅新用户」活动用于拉新；已登录用户则必须按真实新客状态过滤。
      if (!audienceMatches(c.audience, eligibleNewUser)) continue;
      const onlyNewUsers = Boolean(
        parseJson<{ onlyNewUsers?: boolean }>(c.audience, {}).onlyNewUsers,
      );
      if (c.type === 'limited_price') {
        const payload = parseJson<{ productId?: string; priceCents?: number }>(c.payload, {});
        const product = payload.productId ? productById.get(payload.productId) : undefined;
        if (!product || !Number.isInteger(payload.priceCents)) continue;
        const priceCents = Math.min(payload.priceCents as number, product.priceCents);
        if (priceCents >= product.priceCents) continue;
        out.push({
          id: c.id,
          name: c.name,
          type: 'limited_price',
          startAt: c.startAt.toISOString(),
          endAt: c.endAt.toISOString(),
          product,
          priceCents,
        });
      } else {
        const payload = parseJson<{ capabilityIds?: string[] }>(c.payload, {});
        const capabilityIds = Array.isArray(payload.capabilityIds) ? payload.capabilityIds : [];
        if (capabilityIds.length === 0) continue;
        out.push({
          id: c.id,
          name: c.name,
          type: 'limited_free',
          startAt: c.startAt.toISOString(),
          endAt: c.endAt.toISOString(),
          capabilityIds,
          ...(onlyNewUsers ? { onlyNewUsers: true } : {}),
        });
      }
    }
    return out;
  }

  /** 限时免费当前覆盖的能力 id 集合（供生成链路判定免积分） */
  async freeCapabilityIds(userId?: string): Promise<Set<string>> {
    const now = new Date();
    const rows = await this.prisma.campaign.findMany({
      where: { type: 'limited_free', status: 'active', startAt: { lte: now }, endAt: { gte: now } },
      select: { payload: true, audience: true },
    });
    const eligibleNewUser = userId ? await isNewUser(userId, this.prisma) : null;
    const set = new Set<string>();
    for (const r of rows) {
      if (!audienceMatches(r.audience, eligibleNewUser)) continue;
      const payload = parseJson<{ capabilityIds?: string[] }>(r.payload, {});
      for (const id of payload.capabilityIds ?? []) set.add(id);
    }
    return set;
  }

  /**
   * 到期活动收尾（调度器调用）。
   *
   * 把 endAt 已过但 status 仍为 active 的活动置为 ended。
   *
   * ⚠ **不恢复 Product.priceCents**：限时价从不写商品本体价格（见 schema 注释），
   * 所以「到期恢复」天然成立 —— 这里只改状态，没有需要回滚的副作用。
   * 这正是当初不落 Product 表的理由，若改成落表，这里就得补还原逻辑且容易漏。
   */
  async expireCampaigns(): Promise<number> {
    const now = new Date();
    const res = await this.prisma.campaign.updateMany({
      where: { status: 'active', endAt: { lt: now } },
      data: { status: 'ended' },
    });
    if (res.count > 0) this.log.log(`活动到期自动结束: ${res.count} 个`);
    return res.count;
  }

  // ════════════════════════════════════════════════════════════════
  // 结算侧计算
  // ════════════════════════════════════════════════════════════════

  /**
   * 计算限时价活动对本单的最大优惠。
   *
   * 返回对整单优惠额最大的那个活动（不是每商品各算一条）——结算只取一个来源，
   * 与「券与活动不叠加」的约定一致。
   *
   * @param campaignIds undefined = 自动匹配当前所有生效活动；[] = 明确不参与活动；
   *   非空 = 只考虑指定活动。三种语义必须可区分，否则空数组会悄悄变成自动匹配。
   */
  async settleBestCampaign(params: {
    userId: string;
    items: DiscountItem[];
    campaignIds?: string[];
    db: Prisma.TransactionClient | PrismaService;
  }): Promise<CampaignDiscount | null> {
    const { db, items } = params;
    const explicit = params.campaignIds !== undefined ? params.campaignIds : null;
    const productIds = items.map((i) => i.productId);

    const now = new Date();
    const rows =
      explicit?.length === 0
        ? []
        : await db.campaign.findMany({
            where: {
              type: 'limited_price',
              status: 'active',
              startAt: { lte: now },
              endAt: { gte: now },
              ...(explicit ? { id: { in: explicit } } : {}),
            },
          });
    const eligibleNewUser = await isNewUser(params.userId, db);

    /*
     * 自动匹配时，每个商品只允许「当前最优（最低成交价）」的那个活动参与。
     *
     * 原实现在循环里逐个调用 `findLimitedPriceCampaign`：每个活动都要重新查
     * 商品、重查全部活动、再查一次新用户资格 —— N 个活动就是 3N 次查询，
     * 而且发生在建单事务里，会拉长写锁持有时间。这里一次性算好：
     * 先取在架商品，再按与 `findLimitedPriceCampaign` 相同的规则选最优活动。
     */
    let bestCampaignByProduct: Map<string, string> | null = null;
    if (!explicit && productIds.length > 0) {
      const activeProducts = await db.product.findMany({
        where: { id: { in: [...new Set(productIds)] }, status: 'active' },
        select: { id: true, priceCents: true },
      });
      const priceById = new Map(activeProducts.map((product) => [product.id, product.priceCents]));
      bestCampaignByProduct = new Map();
      const bestPriceByProduct = new Map<string, number>();
      for (const c of rows) {
        if (!audienceMatches(c.audience, eligibleNewUser)) continue;
        const payload = parseJson<{ productId?: string; priceCents?: number }>(c.payload, {});
        if (!payload.productId || !Number.isInteger(payload.priceCents)) continue;
        const originalPrice = priceById.get(payload.productId);
        // 商品已下架 / 不存在时活动不生效，不能把它拉回可购买状态
        if (originalPrice === undefined) continue;
        // 活动价高于原价时按原价计，不允许「名为优惠实为涨价」
        const price = Math.min(payload.priceCents as number, originalPrice);
        const previous = bestPriceByProduct.get(payload.productId);
        if (previous === undefined || price < previous) {
          bestPriceByProduct.set(payload.productId, price);
          bestCampaignByProduct.set(payload.productId, c.id);
        }
      }
    }

    let best: CampaignDiscount | null = null;
    for (const c of rows) {
      if (!audienceMatches(c.audience, eligibleNewUser)) continue;
      const payload = parseJson<{ productId?: string; priceCents?: number }>(c.payload, {});
      if (!payload.productId || !Number.isInteger(payload.priceCents)) continue;
      if (!productIds.includes(payload.productId)) continue;

      // 自动匹配时只让该商品的最优活动参与，与逐活动回查的语义一致
      if (bestCampaignByProduct && bestCampaignByProduct.get(payload.productId) !== c.id) continue;

      const matched = items.filter((i) => i.productId === payload.productId);
      const quantity = matched.reduce((s, i) => s + i.quantity, 0);
      // 多个订单项同商品时以最低单价为基准算一次，避免按不同快照价重复计优惠
      const basePriceCents = Math.min(...matched.map((i) => i.priceCents));
      const campaignPriceCents = Math.min(payload.priceCents as number, basePriceCents);
      const discount = Math.max(0, basePriceCents - campaignPriceCents) * quantity;
      if (discount <= 0) continue;

      if (!best || discount > best.discount) {
        best = {
          id: c.id,
          discount,
          name: c.name,
          snapshot: {
            type: 'campaign',
            campaignId: c.id,
            campaignName: c.name,
            productId: payload.productId,
            basePriceCents,
            campaignPriceCents,
            quantity,
            discountCents: discount,
            capturedAt: new Date().toISOString(),
          },
        };
      }
    }
    return best;
  }

  // ════════════════════════════════════════════════════════════════
  // 视图与内部
  // ════════════════════════════════════════════════════════════════

  /**
   * 活动列表用的筛选条件。
   *
   * `status` 是人工开关（保留给旧深链与 API 调用方），`effective` 是列表实际
   * 展示的派生生效态。两者可单独使用；同时传入时按 AND 收窄，不做隐式覆盖。
   * 派生条件必须与 `toCampaignView` 的分支一一对应，否则「筛出来的和看到的不一致」。
   */
  private campaignWhere(query: CampaignListQuery): Prisma.CampaignWhereInput {
    const now = new Date();
    const effectiveWhere: Prisma.CampaignWhereInput =
      query.effective === 'live'
        ? { status: 'active', startAt: { lte: now }, endAt: { gte: now } }
        : query.effective === 'scheduled'
          ? { status: 'active', startAt: { gt: now } }
          : query.effective === 'ended'
            ? { OR: [{ status: 'ended' }, { status: 'active', endAt: { lt: now } }] }
            : query.effective === 'draft'
              ? { status: 'draft' }
              : query.effective === 'off'
                ? { status: 'off' }
                : {};
    return {
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...effectiveWhere,
      ...(query.keyword ? { name: { contains: query.keyword } } : {}),
      ...(query.from || query.to
        ? {
            startAt: {
              ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
              ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    };
  }

  private toCampaignView(c: any, now: Date, billingCount = 0) {
    const payload = parseJson<Record<string, unknown>>(c.payload, {});
    const notStarted = now < new Date(c.startAt);
    const expired = now > new Date(c.endAt);

    /*
     * 人工状态优先，只有 active 才按时间窗派生生效态。
     * 旧实现把时间窗判断放在 status 之前：人工置为 ended 的活动（仍在窗内）
     * 会显示「草稿」，draft 且窗未到会显示「未开始」——运营从列表看不出
     * 自己设的状态，也无法把「未开始」和「草稿」区分开。
     */
    const effective: 'draft' | 'live' | 'scheduled' | 'ended' | 'off' =
      c.status === 'off'
        ? 'off'
        : c.status === 'draft'
          ? 'draft'
          : c.status === 'ended'
            ? 'ended'
            : notStarted
              ? 'scheduled'
              : expired
                ? 'ended'
                : 'live';

    return {
      id: c.id,
      name: c.name,
      type: c.type,
      typeLabel: CAMPAIGN_TYPE_LABELS[c.type as CampaignType] ?? c.type,
      payload,
      startAt: c.startAt,
      endAt: c.endAt,
      status: c.status,
      statusLabel: CAMPAIGN_STATUS_LABELS[c.status as CampaignStatus] ?? c.status,
      effective,
      audience: parseJson<Record<string, unknown>>(c.audience, {}),
      orderCount: c._count?.orders ?? 0,
      /** 限时免费账单引用数（BillingOrder.promotionId），删除预检要和订单一起算 */
      billingCount,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }
}
