/**
 * 商品的表单草稿与下拉选项。
 *
 * 金额在表单里留字符串（避免每次输入都做一次有损转换），
 * 转换只在 `toDraft`（回填）与 `toProductPayload`（提交）两处发生。
 */

import { z } from 'zod';
import type { AdminProduct } from './types';

/** 本页缓存的键根。 */
export const PRODUCTS_QUERY_KEY = 'admin-products';

export type ProductCurrency = 'CNY' | 'USD';
export type ProductSaleStrategy = 'unlimited' | 'periodic' | 'inventory' | 'timed';

export interface ProductDraft {
  sku: string;
  name: string;
  description: string;
  currency: ProductCurrency;
  /** 元 / 美元 */
  priceYuan: string;
  /** 元；空串 = 无划线价 */
  originalPriceYuan: string;
  credits: string;
  /** 0 = 永久 */
  creditsValidDays: string;
  grantType: 'immediate' | 'manual';
  sortOrder: string;
  saleStrategy: ProductSaleStrategy;
  periodDays: string;
  periodPurchaseLimit: string;
  stockTotal: string;
  /** datetime-local 值（yyyy-mm-ddTHH:mm）；空串 = 未设置 */
  saleStartAt: string;
  saleEndAt: string;
}

/**
 * 新建商品的默认排序权重。
 *
 * 取 100 而不是 0: 排序值「小的靠前」, 新商品默认插到现有商品之后,
 * 而不是和排在最前的老商品挤在同一档里。要置顶就在表单里改小。
 * 与后端 `commerce-admin.service.ts` 的 `PRODUCT_DEFAULT_SORT_ORDER` 同值。
 */
export const DEFAULT_SORT_ORDER = '100';

export const EMPTY_DRAFT: ProductDraft = {
  sku: '',
  name: '',
  description: '',
  currency: 'CNY',
  priceYuan: '',
  originalPriceYuan: '',
  credits: '',
  creditsValidDays: '0',
  grantType: 'immediate',
  sortOrder: DEFAULT_SORT_ORDER,
  saleStrategy: 'unlimited',
  periodDays: '30',
  periodPurchaseLimit: '1',
  stockTotal: '',
  saleStartAt: '',
  saleEndAt: '',
};

export const CURRENCY_OPTIONS: Array<{ value: ProductCurrency; label: string }> = [
  { value: 'CNY', label: '人民币 CNY' },
  { value: 'USD', label: '美元 USD' },
];

/** 上架策略：与后端 `SALE_STRATEGIES` 同源 */
export const SALE_STRATEGY_OPTIONS: Array<{ value: ProductSaleStrategy; label: string }> = [
  { value: 'unlimited', label: '不限量' },
  { value: 'periodic', label: '周期限购' },
  { value: 'inventory', label: '限量库存' },
  { value: 'timed', label: '限时售卖' },
];

export const SALE_STRATEGY_LABELS: Record<ProductSaleStrategy, string> = {
  unlimited: '不限量',
  periodic: '周期限购',
  inventory: '限量库存',
  timed: '限时售卖',
};

/** 后端派生的售卖状态；`on_sale` 不额外标注，避免和在售标签重复 */
export const SALE_STATUS_LABELS: Record<AdminProduct['saleStatus'], string> = {
  disabled: '已下架',
  on_sale: '',
  upcoming: '未开售',
  ended: '已结束',
  sold_out: '已售罄',
};

/** 商品状态文案：表格、筛选 chip 与下拉共用一份 */
export const STATUS_LABELS: Record<'active' | 'offline', string> = {
  active: '在售',
  offline: '已下架',
};

export const STATUS_OPTIONS = [
  { value: 'active', label: '在售' },
  { value: 'offline', label: '已下架' },
];

/** 发放方式短文案：列表与 chip 用短口径，表单下拉再用完整说明 */
export const GRANT_TYPE_LABELS: Record<'immediate' | 'manual', string> = {
  immediate: '支付即发放',
  manual: '人工发放',
};

export const GRANT_TYPE_OPTIONS = [
  { value: 'immediate', label: '支付成功即发放' },
  { value: 'manual', label: '人工发放' },
];

/** 筛选下拉用短口径，与 chip / 列表文案一致 */
export const GRANT_TYPE_FILTER_OPTIONS = [
  { value: 'immediate', label: '支付即发放' },
  { value: 'manual', label: '人工发放' },
];

const moneyPattern = /^\d+(\.\d{1,2})?$/;

function isNonNegativeInt(text: string): boolean {
  const value = Number(text);
  return Number.isInteger(value) && value >= 0;
}

/**
 * 商品表单校验。校验逐字段落到控件下方，单位换算仍在 `toProductPayload`。
 *
 * `creating` 决定 SKU 是否必填（编辑态 SKU 锁定，不参与提交）；上架策略的
 * 专属字段只在对应策略下校验，避免把 0 当成非法值发给后端 DTO。
 */
export function productFormSchema({ creating }: { creating: boolean }) {
  return z
    .object({
      sku: z.string(),
      name: z.string().trim().min(1, '请填写商品名称').max(80, '商品名称最多 80 个字符'),
      description: z.string().max(500, '商品描述最多 500 个字符'),
      currency: z.enum(['CNY', 'USD']),
      priceYuan: z.string(),
      originalPriceYuan: z.string(),
      credits: z.string(),
      creditsValidDays: z.string(),
      grantType: z.enum(['immediate', 'manual']),
      sortOrder: z.string(),
      saleStrategy: z.enum(['unlimited', 'periodic', 'inventory', 'timed']),
      periodDays: z.string(),
      periodPurchaseLimit: z.string(),
      stockTotal: z.string(),
      saleStartAt: z.string(),
      saleEndAt: z.string(),
    })
    .superRefine((draft, ctx) => {
      if (creating && !/^[A-Za-z0-9-]{1,40}$/.test(draft.sku.trim())) {
        ctx.addIssue({
          code: 'custom',
          path: ['sku'],
          message: 'SKU 只能包含字母、数字与连字符，长度 1~40',
        });
      }

      if (!moneyPattern.test(draft.priceYuan.trim())) {
        ctx.addIssue({
          code: 'custom',
          path: ['priceYuan'],
          message: '售价格式不正确，请填两位小数的金额，如 9.90',
        });
      }

      if (draft.originalPriceYuan.trim() && !moneyPattern.test(draft.originalPriceYuan.trim())) {
        ctx.addIssue({
          code: 'custom',
          path: ['originalPriceYuan'],
          message: '划线价格式不正确',
        });
      }

      if (!isNonNegativeInt(draft.credits)) {
        ctx.addIssue({
          code: 'custom',
          path: ['credits'],
          message: '赠送积分必须是非负整数',
        });
      }

      if (!isNonNegativeInt(draft.creditsValidDays || '0')) {
        ctx.addIssue({
          code: 'custom',
          path: ['creditsValidDays'],
          message: '积分有效期必须是非负整数天',
        });
      }

      if (draft.sortOrder.trim() !== '' && !isNonNegativeInt(draft.sortOrder)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sortOrder'],
          message: '排序权重必须是非负整数',
        });
      }

      if (draft.saleStrategy === 'periodic') {
        const days = Number(draft.periodDays || '0');
        if (!Number.isInteger(days) || days < 1 || days > 365) {
          ctx.addIssue({
            code: 'custom',
            path: ['periodDays'],
            message: '周期天数必须在 1–365 之间',
          });
        }
        const limit = Number(draft.periodPurchaseLimit || '0');
        if (!Number.isInteger(limit) || limit < 1 || limit > 999) {
          ctx.addIssue({
            code: 'custom',
            path: ['periodPurchaseLimit'],
            message: '周期限购次数必须在 1–999 之间',
          });
        }
      } else if (draft.saleStrategy === 'inventory') {
        const stock = Number(draft.stockTotal || '0');
        if (!Number.isInteger(stock) || stock < 1) {
          ctx.addIssue({
            code: 'custom',
            path: ['stockTotal'],
            message: '库存商品必须填写大于 0 的库存总量',
          });
        }
      } else if (draft.saleStrategy === 'timed') {
        if (!draft.saleStartAt || !draft.saleEndAt) {
          ctx.addIssue({
            code: 'custom',
            path: ['saleStartAt'],
            message: '限时商品必须填写开始与结束时间',
          });
        } else if (new Date(draft.saleStartAt).getTime() >= new Date(draft.saleEndAt).getTime()) {
          ctx.addIssue({
            code: 'custom',
            path: ['saleStartAt'],
            message: '开售时间必须早于结束时间',
          });
        }
      }
    });
}
