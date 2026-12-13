/**
 * 限时活动的类型 / 状态文案与表单状态。
 *
 * payload 字段随类型而变，表单用一个扁平 `FormState` 承接三种类型，
 * 提交时只取当前类型需要的字段（见 `toCampaignPayload`）。
 */

import { z } from 'zod';

import { toLocalInput } from './utils';
import type { AdminCampaign, CampaignStatus, CampaignType } from './types';
import type { TagTone } from './components';

export const TYPE_LABEL: Record<CampaignType, string> = {
  limited_price: '限时价',
  limited_free: '限时免费',
  popup: '弹窗位',
};

export const STATUS_LABEL: Record<CampaignStatus, { label: string; tone: string }> = {
  draft: { label: '草稿', tone: 'muted' },
  active: { label: '进行中', tone: 'success' },
  ended: { label: '已结束', tone: 'warn' },
  off: { label: '已下线', tone: 'muted' },
};

export const TYPE_OPTIONS = Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }));

export const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, item]) => ({
  value,
  label: item.label,
}));

/** 状态标签色调，与 `StatusTag` 的 `tone` 同形 */
export type { TagTone };

/**
 * 派生生效态优先于人工 status 展示。
 * `status=active` 但时间窗未到，对用户就是不生效；把这种状态显示成「进行中」
 * 会让运营以为活动已在曝光，实际一条都没跑到。
 */
export const EFFECTIVE_META: Record<AdminCampaign['effective'], { label: string; tone: TagTone }> =
  {
    draft: { label: '草稿', tone: 'muted' },
    live: { label: '进行中', tone: 'success' },
    scheduled: { label: '未开始', tone: 'brand' },
    ended: { label: '已结束', tone: 'warn' },
    off: { label: '已下线', tone: 'muted' },
  };

/**
 * 列表状态筛选与「状态」列同口径 —— 下拉用派生生效态，不再用人工 status。
 * 否则运营看到「未开始」却无从筛选，筛「进行中」又会捞到未开始/已结束。
 */
export const EFFECTIVE_OPTIONS = Object.entries(EFFECTIVE_META).map(([value, item]) => ({
  value,
  label: item.label,
}));

export interface FormState {
  name: string;
  type: CampaignType;
  startAt: string;
  endAt: string;
  /** 编辑回填时的原始 ISO：用户没动时间输入就原样提交，避免秒/毫秒被截断 */
  startAtRaw: string;
  endAtRaw: string;
  status: CampaignStatus;
  onlyNewUsers: boolean;
  productId: string;
  /** 表单内统一填**元**，提交时换算成分 */
  priceCents: string;
  capabilityIds: string;
  title: string;
  body: string;
  ctaText: string;
  ctaUrl: string;
}

/** 活动表单校验。payload 字段随类型而变，只在当前类型上校验可见字段。 */
export function campaignFormSchema() {
  return z
    .object({
      name: z.string().trim().min(1, '请填写活动名称').max(60, '活动名称最多 60 个字符'),
      type: z.enum(['limited_price', 'limited_free', 'popup']),
      startAt: z.string(),
      endAt: z.string(),
      startAtRaw: z.string(),
      endAtRaw: z.string(),
      status: z.enum(['draft', 'active', 'ended', 'off']),
      onlyNewUsers: z.boolean(),
      productId: z.string(),
      priceCents: z.string(),
      capabilityIds: z.string(),
      title: z.string(),
      body: z.string(),
      ctaText: z.string(),
      ctaUrl: z.string(),
    })
    .superRefine((form, ctx) => {
      const start = parseCampaignTime(form.startAt, form.startAtRaw);
      const end = parseCampaignTime(form.endAt, form.endAtRaw);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        ctx.addIssue({ code: 'custom', path: ['startAt'], message: '时间格式非法' });
        return;
      }
      if (end <= start) {
        ctx.addIssue({
          code: 'custom',
          path: ['endAt'],
          message: '结束时间必须晚于开始时间',
        });
      }

      if (form.type === 'limited_price') {
        if (!form.productId.trim()) {
          ctx.addIssue({ code: 'custom', path: ['productId'], message: '请选择目标商品' });
        }
        const cents = Math.round(Number(form.priceCents) * 100);
        if (form.priceCents.trim() === '' || !Number.isFinite(cents) || cents < 0) {
          ctx.addIssue({ code: 'custom', path: ['priceCents'], message: '活动价必须是非负数' });
        }
      } else if (form.type === 'limited_free') {
        const ids = form.capabilityIds
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (ids.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['capabilityIds'],
            message: '请至少填写一项功能 ID',
          });
        }
      } else {
        if (!form.title.trim()) {
          ctx.addIssue({ code: 'custom', path: ['title'], message: '请填写弹窗标题' });
        }
        // 站内相对路径：后端限定不接受外链，前端先拦一道给出更友好的提示。
        // `//evil.com` 虽以 / 开头，但浏览器会当协议相对地址跳站外。
        const ctaUrl = form.ctaUrl.trim();
        if (ctaUrl && (!ctaUrl.startsWith('/') || ctaUrl.startsWith('//'))) {
          ctx.addIssue({
            code: 'custom',
            path: ['ctaUrl'],
            message: '跳转地址必须是站内相对路径（以 / 开头，不接受 // 开头的站外地址）',
          });
        }
      }
    });
}

/**
 * `datetime-local` 只到分钟：编辑回填后若用户只改了名称，直接提交会把原有
 * 秒/毫秒抹成 00，限时活动的边界被悄悄挪动。未改动时间输入时沿用原始 ISO。
 */
export function parseCampaignTime(typed: string, raw: string): Date {
  const rawDate = raw ? new Date(raw) : null;
  if (rawDate && Number.isFinite(rawDate.getTime()) && typed === toLocalInput(raw)) {
    return rawDate;
  }
  return new Date(typed);
}

/**
 * 限时活动取数的查询键根。
 *
 * 列表按已生效条件分段缓存；新建 / 启停 / 删除后整域失效。
 */
export const CAMPAIGNS_QUERY_KEY = 'admin-campaigns';
