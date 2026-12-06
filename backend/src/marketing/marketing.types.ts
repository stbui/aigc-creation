/**
 * 营销域共享类型与写入入参。
 *
 * 只放跨 service 复用的东西：券 / 活动的类型、后台写入入参、结算结果。
 * 展示用的中文名与各自的校验规则留在对应 service —— 券的标签只有券服务用，
 * 活动的只有活动服务用，放进这里会让本文件变成第二个「什么都装」的入口。
 */

export type CouponType = 'full_cut' | 'discount' | 'fixed';
export type CouponScope = 'all' | 'product' | 'new_user';
export type CouponStatus = 'on' | 'off';
export type CampaignType = 'limited_price' | 'limited_free' | 'popup';
export type CampaignStatus = 'draft' | 'active' | 'ended' | 'off';
export type InviteTrigger = 'first_pay' | 'register';

/*
 * 后台写入入参。
 *
 * 与 HTTP DTO 分开：DTO 负责格式与取值白名单，这里只描述领域字段。
 * 更新路径允许缺省，缺省字段由 service 与库内现值合并成完整规则后再校验 ——
 * 只改面额也必须按「改后的完整规则」判断，否则跨字段约束会被部分更新绕过。
 */

/** 券写入入参 */
export interface CouponInput {
  /** 券码。创建必填；更新留空表示不改 */
  code?: string;
  name?: string;
  type?: CouponType;
  /** 面额：full_cut / fixed 为减免金额(分)，discount 为折扣万分比 */
  value?: number;
  thresholdCents?: number;
  scope?: CouponScope;
  productIds?: string[];
  totalCount?: number;
  perUserLimit?: number;
  /** ISO8601 */
  validFrom?: string;
  validTo?: string;
  status?: CouponStatus;
}

/** 合并后的券完整规则（更新时由入参与库内现值合并）。校验函数按字段读取，缺省字段自行兜底 */
export interface CouponRuleInput {
  code?: string;
  type?: string;
  value?: number;
  thresholdCents?: number;
  productIds?: string[];
  scope?: string;
  validFrom?: string;
  validTo?: string;
}

/** 活动 payload。字段语义随活动类型而定，见 `CampaignService` 的 validateCampaign */
export interface CampaignPayloadInput {
  /** limited_price: 目标商品 */
  productId?: string;
  /** limited_price: 活动价(分) */
  priceCents?: number;
  /** limited_free: 免费能力 id */
  capabilityIds?: string[];
  /** popup: 标题 / 正文 / 按钮文案 / 站内跳转 */
  title?: string;
  body?: string;
  ctaText?: string;
  ctaUrl?: string;
}

/** 活动写入入参 */
export interface CampaignInput {
  name?: string;
  type?: CampaignType;
  payload?: CampaignPayloadInput;
  /** ISO8601 */
  startAt?: string;
  endAt?: string;
  status?: CampaignStatus;
  onlyNewUsers?: boolean;
}

/** 合并后的活动完整规则。库内历史值可能是任意字符串，校验函数按实际值判断 */
export interface CampaignRuleInput {
  type?: string;
  startAt?: string;
  endAt?: string;
  payload?: CampaignPayloadInput;
}

/** 邀请规则写入入参 */
export interface InviteRuleInput {
  inviterCredits: number;
  inviteeCredits: number;
  triggerOn: InviteTrigger;
  valid?: boolean;
}

/** 签到规则写入入参 */
export interface CheckinRuleInput {
  baseCredits: number;
  bonusRules: Array<{ day: number; bonus: number }>;
  maxStreak?: number;
  dailyCap?: number;
  enabled?: boolean;
}

/** 优惠来源标识：用于快照与展示 */
export type DiscountSource = 'coupon' | 'campaign';

/** 结算优惠结果。discountCents 恒 >= 0 且 <= 原始金额 */
export interface DiscountResult {
  discountCents: number;
  source: DiscountSource | null;
  couponId: string | null;
  couponCode: string | null;
  campaignId: string | null;
  /** 写入 Order.couponSnapshot 的规则快照 */
  snapshot: Record<string, unknown>;
}

/** 结算用的商品明细（服务端价格快照，不接受客户端传入的价格） */
export interface DiscountItem {
  productId: string;
  priceCents: number;
  quantity: number;
}
