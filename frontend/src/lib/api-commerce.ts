import type {
  CreditBalance,
  CreditLedgerPage,
  CreditLot,
  MembershipPlan,
  MyMembership,
  Order,
  OrderListResult,
  Product,
  ProductsResponse,
  SandboxPayResult,
} from '../types/api';
import type { CreateInvoicePayload, Invoice } from '../types/payment';
import { request } from './api-core';
import { openHtmlDocument } from './api-io';

/**
 * C 端交易接口：商品 / 积分 / 会员 / 订单 / 发票。
 *
 * 从 `api.ts` 拆出。后台一侧的交易接口在 `api-admin-commerce`，两者互不引用。
 */

/**
 * 商品 (**公开, 免登录**)。
 *
 * 落地页与积分商城的价目唯一来源 —— 不在前端硬编码任何价格。
 * 与 /capabilities 同为公开接口: 用户没登录也要能看到卖什么。
 */
export const productsApi = {
  list: () => request<ProductsResponse>('/products'),
  detail: (sku: string) => request<Product>(`/products/${encodeURIComponent(sku)}`),
};

/**
 * 积分账户 (需登录)。
 *
 * 余额由后端按批次汇总推导 —— 前端不做任何加减, 也不本地缓存余额,
 * 否则会出现"顶导显示 100, 实际已扣光"这类不一致。
 */
export const creditsApi = {
  balance: () => request<CreditBalance>('/credits/balance'),
  lots: () => request<CreditLot[]>('/credits/lots'),
  ledger: (
    params: {
      limit?: number;
      offset?: number;
      type?: string;
      direction?: 'income' | 'expense';
      /** 业务类型筛选；与 type 取交集 */
      businessType?: string;
    } = {},
  ) => {
    const qs = new URLSearchParams();
    qs.set('limit', String(params.limit ?? 50));
    qs.set('offset', String(params.offset ?? 0));
    if (params.type) qs.set('type', params.type);
    if (params.direction) qs.set('direction', params.direction);
    if (params.businessType) qs.set('businessType', params.businessType);
    return request<CreditLedgerPage>(`/credits/ledger?${qs.toString()}`);
  },
};

/**
 * 会员订阅。
 *
 * `plans` **公开免登录** —— 未登录也要能看到订阅价目才能决定买不买。
 * 其余需登录。
 */
export const membershipApi = {
  plans: () => request<MembershipPlan[]>('/membership/plans'),
  /** 单个套餐（含已下架），仅用于续付既有订单 */
  plan: (id: string) =>
    request<MembershipPlan | null>(`/membership/plans/${encodeURIComponent(id)}`),
  me: () => request<MyMembership>('/membership/me'),
  cancel: () => request<{ expiresAt: string }>('/membership/cancel', { method: 'POST' }),
};

/**
 * 订单与沙箱支付 (需登录)。
 *
 * ⚠ `idempotencyKey` 由前端生成且**同一次下单重试必须复用同一个 key** ——
 * 后端靠它做幂等, 换 key 会被当成新订单重复建单。CheckoutPage 用 ref 持有。
 */
export const ordersApi = {
  /**
   * 下单。幂等键重复提交返回同一订单。
   *
   * `productId` 与 `membershipPlanId` **二选一** (后端强校验):
   *   · productId        → 积分包/套餐商品 (带 quantity、可用券)
   *   · membershipPlanId → 会员订阅 (金额取套餐价, 不叠加券与折扣)
   */
  create: (params: {
    productId?: string;
    quantity?: number;
    membershipPlanId?: string;
    idempotencyKey: string;
    couponCode?: string;
  }) =>
    request<Order>('/orders', {
      method: 'POST',
      body: {
        ...(params.productId
          ? { productId: params.productId, quantity: params.quantity ?? 1 }
          : {}),
        ...(params.membershipPlanId ? { membershipPlanId: params.membershipPlanId } : {}),
        idempotencyKey: params.idempotencyKey,
        ...(params.couponCode ? { couponCode: params.couponCode } : {}),
      },
    }),
  /** 我的订单（服务端分页，返回 total 与各状态真实计数） */
  list: (params: { limit?: number; offset?: number } = {}) => {
    const qs = new URLSearchParams();
    qs.set('limit', String(params.limit ?? 20));
    qs.set('offset', String(params.offset ?? 0));
    return request<OrderListResult>(`/orders?${qs.toString()}`);
  },
  detail: (id: string) => request<Order>(`/orders/${id}`),

  /** 关闭未支付订单。已支付订单只能走退款，后端会拒绝 */
  cancel: (id: string) => request<Order>(`/orders/${id}/cancel`, { method: 'POST' }),

  /**
   * 沙箱支付。
   *
   * ⚠ 沙箱**不产生真实资金流转**, 仅用于开发联调。真实通道接入后此端点废弃。
   * 页面必须显式标注沙箱身份, 不做假支付 UI 蒙混 (docs/payment-detailed-design.md)。
   */
  sandboxPay: (id: string, scenario: 'success' | 'failed' | 'timeout') =>
    request<SandboxPayResult>(`/orders/${id}/pay`, {
      method: 'POST',
      body: { scenario },
    }),
};

/** 发票 (需登录)。一单一票, 开具后可在后台下载可打印 HTML */
export const invoicesApi = {
  create: (payload: CreateInvoicePayload) =>
    request<Invoice>('/invoices', { method: 'POST', body: payload }),

  list: () => request<{ items: Invoice[]; total: number }>('/invoices'),

  detail: (id: string) => request<Invoice>(`/invoices/${id}`),

  /** 在新窗口打开可打印 HTML (带鉴权, 见 openHtmlDocument) */
  preview: (id: string) => openHtmlDocument(`/invoices/${id}/file`),
};
