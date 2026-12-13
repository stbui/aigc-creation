/**
 * 优惠券的文案映射与表单结构和校验。
 *
 * 面额语义随类型而变（折扣是万分比、其余是分），展示与提交都必须先看
 * `type`，不能统一按元处理。表单里用户始终按「元」填金额、按万分比填折扣；
 * 换算只在 `toCouponPayload` 一处发生。
 */

import { z } from 'zod';

import type { AdminCoupon, CouponScope, CouponStatus, CouponType } from './types';
import type { TagTone } from './components';

export const TYPE_LABEL: Record<CouponType, string> = {
  full_cut: '满减',
  discount: '折扣',
  fixed: '固定额',
};

export const SCOPE_LABEL: Record<CouponScope, string> = {
  all: '全站',
  product: '指定商品',
  new_user: '仅新用户首单',
};

export const TYPE_OPTIONS = Object.entries(TYPE_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export const SCOPE_OPTIONS = Object.entries(SCOPE_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export const STATUS_OPTIONS = [
  { value: 'on', label: '启用' },
  { value: 'off', label: '停用' },
];

/** 状态标签色调，与 `StatusTag` 的 `tone` 同形 */
export type { TagTone };

export type { CouponScope, CouponStatus, CouponType };

/** 券的派生生效态：优先于人工开关展示，过期/未开始/售罄不是「停用」 */
export const EFFECTIVE_META: Record<AdminCoupon['effective'], { label: string; tone: TagTone }> = {
  on: { label: '生效中', tone: 'success' },
  off: { label: '已停用', tone: 'muted' },
  expired: { label: '已过期', tone: 'warn' },
  not_started: { label: '未开始', tone: 'brand' },
  sold_out: { label: '已售罄', tone: 'danger' },
};

export interface FormState {
  code: string;
  name: string;
  type: CouponType;
  /** 折扣为万分比；满减 / 固定额为用户输入的**元** —— 只在 toCouponPayload 换算一次 */
  value: string;
  /** 使用门槛，用户输入的**元** —— 只在 toCouponPayload 换算一次 */
  threshold: string;
  scope: CouponScope;
  productIds: string[];
  totalCount: string;
  perUserLimit: string;
  validFrom: string;
  validTo: string;
  status: CouponStatus;
}

/** 券码规则与后端一致：4~24 位大写字母或数字 */
const CODE_PATTERN = /^[A-Z0-9]{4,24}$/;

function isNonNegativeInt(text: string): boolean {
  const value = Number(text);
  return Number.isInteger(value) && value >= 0;
}

/**
 * 券表单校验。`creating` 决定券码是否必填 —— 编辑时券码留空表示不改，
 * 改了等于让用户手里的券集体失效。
 *
 * 面额校验先看 `type`：折扣是万分比（1~9999 的整数），其余是元（必须大于 0）。
 * 错误按字段 path 落到对应控件下方，「哪里错 + 怎么改」都在消息里。
 */
export function couponFormSchema({ creating }: { creating: boolean }) {
  return z
    .object({
      code: z.string(),
      name: z.string().trim().min(1, '请填写券名称').max(60, '券名称最多 60 个字符'),
      type: z.enum(['full_cut', 'discount', 'fixed']),
      value: z.string(),
      threshold: z.string(),
      scope: z.enum(['all', 'product', 'new_user']),
      productIds: z.array(z.string()),
      totalCount: z.string(),
      perUserLimit: z.string(),
      validFrom: z.string(),
      validTo: z.string(),
      status: z.enum(['on', 'off']),
    })
    .superRefine((form, ctx) => {
      if (form.scope === 'product' && form.productIds.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['productIds'],
          message: '指定商品范围至少选择一个商品',
        });
      }
      const code = form.code.trim().toUpperCase();
      if (creating && !CODE_PATTERN.test(code)) {
        ctx.addIssue({
          code: 'custom',
          path: ['code'],
          message: '券码需为 4~24 位大写字母或数字',
        });
      }

      const raw = Number(form.value);
      if (form.value.trim() === '' || !Number.isFinite(raw)) {
        ctx.addIssue({ code: 'custom', path: ['value'], message: '面额必须是数字' });
      } else if (form.type === 'discount') {
        const bps = Math.round(raw);
        if (bps < 1 || bps >= 10000) {
          ctx.addIssue({
            code: 'custom',
            path: ['value'],
            message: '折扣需小于 10 折（万分比 1~9999）',
          });
        }
      } else if (raw <= 0) {
        ctx.addIssue({ code: 'custom', path: ['value'], message: '减免金额必须大于 0' });
      }

      const threshold = Number(form.threshold);
      if (form.threshold.trim() === '' || !Number.isFinite(threshold) || threshold < 0) {
        ctx.addIssue({ code: 'custom', path: ['threshold'], message: '使用门槛必须是非负数' });
      }

      if (!isNonNegativeInt(form.totalCount)) {
        ctx.addIssue({ code: 'custom', path: ['totalCount'], message: '发行总量必须是非负整数' });
      }
      if (!isNonNegativeInt(form.perUserLimit)) {
        ctx.addIssue({ code: 'custom', path: ['perUserLimit'], message: '每人限用必须是非负整数' });
      }

      const from = new Date(form.validFrom);
      const to = new Date(form.validTo);
      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
        ctx.addIssue({ code: 'custom', path: ['validFrom'], message: '有效期格式非法' });
      } else if (to <= from) {
        ctx.addIssue({
          code: 'custom',
          path: ['validTo'],
          message: '失效时间必须晚于生效时间',
        });
      }
    });
}

/**
 * 优惠券取数的查询键根。
 *
 * 列表按已生效条件分段缓存；新建 / 启停 / 删除后整域失效。
 */
export const COUPONS_QUERY_KEY = 'admin-coupons';
