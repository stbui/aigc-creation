import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MembershipService } from '../membership/membership.service';
import { CampaignService } from './campaign.service';
import { CouponService } from './coupon.service';
import type { CouponPreviewItem } from './coupon.service';
import type { DiscountItem, DiscountResult } from './marketing.types';

/** 试算结果。每一行金额都能被用户自行核对：原价 − 会员优惠 − 券/活动优惠 = 应付 */
export interface SettlementQuote {
  subtotalCents: number;
  /** 会员加油包折扣（非会员为 0） */
  memberDiscountCents: number;
  /** 券 / 限时活动优惠（不含会员折扣） */
  discountCents: number;
  payableCents: number;
  appliedSource: 'coupon' | 'campaign' | null;
  appliedCouponCode: string | null;
  appliedCampaignId: string | null;
  notStackedNotice: string | null;
  coupons: CouponPreviewItem[];
  items: Array<{
    productId: string;
    name: string;
    priceCents: number;
    credits: number;
    quantity: number;
    available: boolean;
  }>;
}

/**
 * 结算优惠编排。
 *
 * 职责：把「会员折扣 → 券 / 活动取更优」这条顺序固定在一处。
 *
 * **为什么顺序必须固定**：下单链路与 C 端试算必须得到同一结果。试算如果只算券，
 * 会员看到的「应付金额」会比实际扣款高，下单后金额突然变小。
 *
 * **为什么券与活动不叠加**：叠加会让优惠金额随规则组合爆炸，用户拿到手的价格
 * 无法事前解释（admin-detailed-design.md §12.6）。
 *
 * **为什么优惠只算一次并写快照**：券规则事后可改、活动会到期；结算时实时查营销表
 * 会让同一张订单在「下单瞬间」与「支付瞬间」得到不同金额，对账必然出现无法解释的差额。
 *
 * 本服务不实现券规则（`CouponService`）与活动规则（`CampaignService`），只做取舍。
 */
@Injectable()
export class DiscountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly coupons: CouponService,
    private readonly campaigns: CampaignService,
  ) {}

  /**
   * C 端结算试算（幂等、不落库）。
   *
   * 商品价格从服务端读取，不接受客户端传入的价格。
   */
  async quoteSettlement(input: {
    userId: string;
    productIds: string[];
    quantities: number[];
    couponCode?: string | null;
    campaignIds?: string[];
  }): Promise<SettlementQuote> {
    const { userId, productIds, quantities } = input;
    if (!productIds.length) {
      return {
        subtotalCents: 0,
        memberDiscountCents: 0,
        discountCents: 0,
        payableCents: 0,
        appliedSource: null,
        appliedCouponCode: null,
        appliedCampaignId: null,
        notStackedNotice: null,
        coupons: [],
        items: [],
      };
    }

    const snapshot = await this.quoteItems(productIds);
    const items = productIds.map((id, i) => {
      const p = snapshot.get(id);
      return {
        productId: id,
        name: p?.name ?? '',
        priceCents: p?.priceCents ?? 0,
        credits: p?.credits ?? 0,
        quantity: quantities?.[i] ?? 1,
        available: Boolean(p) && p.status === 'active',
      };
    });

    const validItems: DiscountItem[] = items
      .filter((i) => i.available)
      .map(({ productId, priceCents, quantity }) => ({ productId, priceCents, quantity }));

    const subtotalCents = validItems.reduce((s, i) => s + i.priceCents * i.quantity, 0);

    /*
     * 会员加油包折扣必须进入试算。
     *
     * 下单链路先执行 membership.quoteOrder，再叠加券/活动；这里与下单保持
     * 同一顺序，并单独返回会员优惠金额，让前端能逐行解释
     * 「原价 − 会员优惠 − 券优惠 = 应付」。
     */
    const memberQuote = await this.membership.quoteOrder(userId, subtotalCents, {
      isSubscription: false,
    });
    const memberDiscountCents = Math.max(0, subtotalCents - memberQuote.finalCents);
    const afterMemberCents = memberQuote.finalCents;

    const discount = await this.settleDiscount({
      userId,
      items: validItems,
      couponCode: input.couponCode ?? null,
      campaignIds: input.campaignIds,
    });

    const couponDiscountCents = Math.min(discount.discountCents, afterMemberCents);
    const coupons = await this.coupons.previewCoupons({ userId, items: validItems });

    return {
      subtotalCents,
      memberDiscountCents,
      discountCents: couponDiscountCents,
      payableCents: Math.max(0, afterMemberCents - couponDiscountCents),
      // 明确告知取的是哪一个优惠，以及另一个被放弃了 —— 用户自己能核对
      appliedSource: discount.source,
      appliedCouponCode: discount.couponCode,
      appliedCampaignId: discount.campaignId,
      notStackedNotice: (discount.snapshot as { notStacked?: boolean })?.notStacked
        ? '优惠券与限时活动不叠加, 已自动取优惠金额更高的一项'
        : null,
      coupons,
      items,
    };
  }

  /**
   * 结算优惠计算入口。
   *
   * @param couponCode 用户输入的券码，可为空（纯用活动优惠）
   * @param campaignIds 用户勾选参与的活动；省略时**自动匹配**所有命中商品的在架活动 ——
   *   自动匹配是默认行为：限时价的意义就是「到点自动生效」，要求用户手选活动
   *   会让活动形同虚设。传空数组则显式表示「不参与任何活动」。
   * @param tx 建单事务内传入，所有校验与最终优惠计算都读取同一事务快照
   * @param lockCouponForReservation 在事务内首次计算券时一并取得 Coupon 行写锁
   */
  async settleDiscount(params: {
    userId: string;
    items: DiscountItem[];
    couponCode?: string | null;
    campaignIds?: string[];
    tx?: Prisma.TransactionClient;
    lockCouponForReservation?: boolean;
  }): Promise<DiscountResult> {
    const db = (params.tx ?? this.prisma) as Prisma.TransactionClient;
    const empty: DiscountResult = {
      discountCents: 0,
      source: null,
      couponId: null,
      couponCode: null,
      campaignId: null,
      snapshot: {},
    };

    // 活动侧：逐商品找当前生效限时价，取对整单总优惠最大的那个活动
    const campaignBest = await this.campaigns.settleBestCampaign({
      userId: params.userId,
      items: params.items,
      campaignIds: params.campaignIds,
      db,
    });

    // 券侧
    let couponBest: {
      id: string;
      code: string;
      discount: number;
      snapshot: Record<string, unknown>;
    } | null = null;
    let couponWarning: string | null = null;

    if (params.couponCode?.trim()) {
      const evaluated = await this.coupons.evaluateCoupon({
        userId: params.userId,
        code: params.couponCode,
        items: params.items,
        db,
        lockForReservation: params.lockCouponForReservation,
      });
      if (evaluated.reason) {
        couponWarning = evaluated.reason;
      } else if (evaluated.discountCents > 0) {
        const c = evaluated.coupon;
        couponBest = {
          id: c.id,
          code: c.code,
          discount: evaluated.discountCents,
          snapshot: {
            type: 'coupon',
            couponId: c.id,
            couponCode: c.code,
            couponName: c.name,
            couponType: c.type,
            couponValue: c.value,
            thresholdCents: c.thresholdCents,
            scope: c.scope,
            discountCents: evaluated.discountCents,
            // 快照时间：事后券规则改动不影响此单，靠这个字段还原当时规则
            capturedAt: new Date().toISOString(),
          },
        };
      }
    }

    // 取更优者，平手取券（券是用户主动输入的，优先满足显式意图）
    const couponAmt = couponBest?.discount ?? 0;
    const campaignAmt = campaignBest?.discount ?? 0;

    if (campaignAmt > couponAmt && campaignBest) {
      return {
        discountCents: campaignAmt,
        source: 'campaign',
        couponId: null,
        couponCode: null,
        campaignId: campaignBest.id,
        snapshot: {
          ...campaignBest.snapshot,
          ...(couponWarning ? { couponWarning } : {}),
          notStacked:
            couponAmt > 0 ? { couponCode: couponBest?.code, couponDiscount: couponAmt } : undefined,
        },
      };
    }
    if (couponBest) {
      return {
        discountCents: couponAmt,
        source: 'coupon',
        couponId: couponBest.id,
        couponCode: couponBest.code,
        campaignId: null,
        snapshot: {
          ...couponBest.snapshot,
          ...(campaignAmt > 0
            ? { notStacked: { campaignId: campaignBest.id, campaignDiscount: campaignAmt } }
            : {}),
        },
      };
    }
    return { ...empty, snapshot: couponWarning ? { couponWarning } : {} };
  }

  /**
   * 结算试算所需的商品快照。
   *
   * ⚠ 只返回**下单所需**的字段，不含成本 / 毛利等后台字段 ——
   * 试算是公开端点，返回整个商品对象等于把内部定价结构送给前端。
   */
  private async quoteItems(
    productIds: string[],
  ): Promise<Map<string, { name: string; priceCents: number; credits: number; status: string }>> {
    const rows = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, priceCents: true, credits: true, status: true },
    });
    return new Map(rows.map((r) => [r.id, r]));
  }
}
