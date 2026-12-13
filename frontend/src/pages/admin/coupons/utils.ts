/**
 * 优惠券的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 */

import type { AdminCoupon, CouponType, UpsertCouponPayload } from './types';
import { formatYuanPlain } from '~/admin-ui/components/admin';
import type { FormState } from './constants';

/** react-query 的错误是 `unknown`；页面只要一段可展示的文案。 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/** 分 → 元（统一实现在 admin-ui/lib/format.ts） */
export { formatDate } from '~/admin-ui/components/admin';
export {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from '~/admin-ui/components/admin';
export const yuan = formatYuanPlain;

// 大写字母去掉 O/I，数字去掉 0/1：避免人工核对时把券码看错。
const COUPON_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O I 0 1

/** 生成 12 位大写券码；排除容易混淆的 O/0/I/1，降低人工核对成本。 */
export function generateCouponCode(length = 12): string {
  const size = Math.max(4, Math.min(24, Math.floor(length)));
  const values = new Uint32Array(size);
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) cryptoApi.getRandomValues(values);

  return Array.from(values, (value) => {
    const random = value || Math.floor(Math.random() * 0xffffffff);
    return COUPON_CODE_ALPHABET[random % COUPON_CODE_ALPHABET.length];
  }).join('');
}

/** 面额展示：语义随类型而变，不统一按元显示 */
export function faceValue(c: { type: CouponType; value: number }): string {
  if (c.type === 'discount') {
    // 万分比 → 折数: 8500 → 8.5折
    const zhe = (c.value / 1000).toFixed(2).replace(/\.?0+$/, '');
    return `${zhe} 折`;
  }
  return `¥${yuan(c.value)}`;
}

/**
 * 删除前置条件：只有从没产生过订单的券能物理删除。
 *
 * 有关联订单的券要保留记录供对账回查，只能停用。返回 `null` 表示可以删；
 * 否则返回可直接展示给运营的提示 —— 文案里必须给出下一步，只说「不能删除」
 * 等于把问题丢回给人猜。后端仍会再校验一次，防并发窗口。
 */
export function deleteBlockedReason(coupon: Pick<AdminCoupon, 'orderCount'>): string | null {
  if (coupon.orderCount <= 0) return null;
  return `该优惠券已有 ${coupon.orderCount} 笔关联订单，不能删除；请改为停用`;
}

/** 时间格式化为 datetime-local 需要的格式 */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function emptyForm(): FormState {
  const now = new Date();
  const later = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
  return {
    code: '',
    name: '',
    type: 'full_cut',
    value: '',
    threshold: '0',
    scope: 'all',
    productIds: [],
    totalCount: '0',
    perUserLimit: '1',
    validFrom: toLocalInput(now.toISOString()),
    validTo: toLocalInput(later.toISOString()),
    status: 'on',
  };
}

/** 表单 → payload。校验已在 `couponFormSchema` 完成，这里只做单位换算。 */
export function toCouponPayload(form: FormState, editing: AdminCoupon | null): UpsertCouponPayload {
  // ⚠ value 的单位是**分**，与 thresholdCents 一致（后端直接拿两者比较，
  // 传元会让「满 100 减 200」这类负价校验失效）。用户在 UI 上输入的是元，
  // 这里负责换算。
  const raw = Number(form.value);
  const value =
    form.type === 'discount'
      ? // 折扣的 value 是万分比，不是金额 —— 不做元/分换算
        Math.round(raw)
      : Math.round(raw * 100);

  const payload: UpsertCouponPayload = {
    name: form.name.trim(),
    type: form.type,
    value,
    // 门槛：表单内存元 → 存库用分（只在这里换算一次）
    thresholdCents: Math.round(Number(form.threshold) * 100),
    scope: form.scope,
    productIds: form.scope === 'product' ? form.productIds : [],
    totalCount: Number(form.totalCount) || 0,
    perUserLimit: Number(form.perUserLimit) || 0,
    validFrom: new Date(form.validFrom).toISOString(),
    validTo: new Date(form.validTo).toISOString(),
    status: form.status,
  };
  // 创建时券码必填；更新留空表示不改（校验已在 schema 按 creating 分支处理）
  if (!editing) payload.code = form.code.trim().toUpperCase();
  return payload;
}
