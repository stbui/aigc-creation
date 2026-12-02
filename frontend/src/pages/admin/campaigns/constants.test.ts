import { describe, expect, it } from 'vitest';

import { campaignFormSchema, type FormState } from './constants';
import { emptyForm, toCampaignPayload, toLocalInput } from './utils';

function draft(patch: Partial<FormState> = {}): FormState {
  return { ...emptyForm(), name: '双十一', ...patch };
}

function issuePaths(state: FormState): string[] {
  const result = campaignFormSchema().safeParse(state);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('campaignFormSchema', () => {
  it('结束时间必须晚于开始时间', () => {
    expect(issuePaths(draft({ startAt: '2026-01-02T00:00', endAt: '2026-01-01T00:00' }))).toContain(
      'endAt',
    );
  });

  it('限时价要求目标商品与活动价', () => {
    const paths = issuePaths(draft({ type: 'limited_price', productId: '', priceCents: '' }));
    expect(paths).toEqual(expect.arrayContaining(['productId', 'priceCents']));
  });

  it('限时免费要求至少一项能力 ID', () => {
    expect(issuePaths(draft({ type: 'limited_free', capabilityIds: ' , ' }))).toContain(
      'capabilityIds',
    );
  });

  it('弹窗跳转只接受站内相对路径', () => {
    const base = { type: 'popup' as const, title: '活动', ctaUrl: '' };
    expect(issuePaths(draft({ ...base, ctaUrl: '//evil.com' }))).toContain('ctaUrl');
    expect(issuePaths(draft({ ...base, ctaUrl: '/campaigns/1' }))).not.toContain('ctaUrl');
  });
});

describe('toCampaignPayload', () => {
  it('活动价元 → 分，只提交当前类型字段', () => {
    const payload = toCampaignPayload(
      draft({ type: 'limited_price', productId: 'p1', priceCents: '9.9', title: '残留标题' }),
    );
    expect(payload.payload).toEqual({ productId: 'p1', priceCents: 990 });
  });

  it('限时免费把能力 ID 拆分去空白', () => {
    const payload = toCampaignPayload(
      draft({ type: 'limited_free', capabilityIds: 'free_create, image_edit' }),
    );
    expect(payload.payload).toEqual({ capabilityIds: ['free_create', 'image_edit'] });
  });

  it('时间未改动时沿用原始 ISO，保留秒与毫秒', () => {
    const raw = '2026-01-01T00:00:30.500Z';
    const payload = toCampaignPayload(
      draft({
        startAt: toLocalInput(raw),
        endAt: toLocalInput('2026-02-01T00:00:00Z'),
        startAtRaw: raw,
      }),
    );
    expect(payload.startAt).toBe(raw);
  });
});
