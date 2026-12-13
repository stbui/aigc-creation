/**
 * 限时活动的纯函数入口 —— 目录内文件的唯一纯函数来源。
 *
 * 金额只在提交边界换算一次（元 → 分）；编辑回填后不再乘 100。
 */

import type { AdminCampaign, UpsertCampaignPayload } from './types';
import { formatYuanPlain } from '~/admin-ui/components/admin';
import { parseCampaignTime, type FormState } from './constants';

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

export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** payload 摘要：不同类型展示不同内容，统一抽象成一行可读描述 */
export function payloadSummary(c: AdminCampaign): string {
  const p = c.payload ?? {};
  if (c.type === 'limited_price') {
    return p.priceCents !== undefined ? `活动价 ¥${yuan(p.priceCents)}` : '未设置活动价';
  }
  if (c.type === 'limited_free') {
    const ids = p.capabilityIds ?? [];
    return ids.length ? `${ids.length} 项功能免费` : '未选择功能';
  }
  return p.title || '未设置标题';
}

/** 是否在时间窗内 —— active 但不在窗内是「配置了但没生效」，需要能看出来 */
export function inWindow(c: AdminCampaign): boolean {
  const now = Date.now();
  return now >= new Date(c.startAt).getTime() && now <= new Date(c.endAt).getTime();
}

export function emptyForm(): FormState {
  const now = new Date();
  const later = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  return {
    name: '',
    type: 'limited_price',
    startAt: toLocalInput(now.toISOString()),
    endAt: toLocalInput(later.toISOString()),
    startAtRaw: '',
    endAtRaw: '',
    status: 'draft',
    onlyNewUsers: false,
    productId: '',
    priceCents: '',
    capabilityIds: '',
    title: '',
    body: '',
    ctaText: '',
    ctaUrl: '',
  };
}

/**
 * 表单 → 提交体。校验已在 `campaignFormSchema` 完成，这里只做单位换算与
 * 「只提交当前类型需要的字段」—— 混着提交会让后端拿到属于其它类型的字段，
 * 后续改动类型时残留数据会意外生效。
 */
export function toCampaignPayload(form: FormState): UpsertCampaignPayload {
  const start = parseCampaignTime(form.startAt, form.startAtRaw);
  const end = parseCampaignTime(form.endAt, form.endAtRaw);

  const payload: UpsertCampaignPayload = {
    name: form.name.trim(),
    type: form.type,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    status: form.status,
    onlyNewUsers: form.onlyNewUsers,
    payload: {},
  };

  if (form.type === 'limited_price') {
    payload.payload = {
      productId: form.productId.trim(),
      priceCents: Math.round(Number(form.priceCents) * 100),
    };
  } else if (form.type === 'limited_free') {
    payload.payload = {
      capabilityIds: form.capabilityIds
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
  } else {
    payload.payload = {
      title: form.title.trim(),
      body: form.body.trim(),
      ctaText: form.ctaText.trim(),
      ctaUrl: form.ctaUrl.trim(),
    };
  }
  return payload;
}
