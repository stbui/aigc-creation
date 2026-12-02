import { describe, expect, it } from 'vitest';

import { couponFormSchema, type FormState } from './constants';
import { emptyForm, toCouponPayload } from './utils';

function draft(patch: Partial<FormState> = {}): FormState {
  return { ...emptyForm(), code: 'WELCOME10', value: '10', ...patch };
}

function issuePaths(state: FormState, creating = true): string[] {
  const result = couponFormSchema({ creating }).safeParse(state);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('couponFormSchema', () => {
  it('新建要求券码为 4~24 位大写字母或数字', () => {
    expect(issuePaths(draft({ code: 'ab1' }))).toContain('code');
    expect(issuePaths(draft({ code: 'WELCOME10' }))).not.toContain('code');
  });

  it('编辑时券码留空表示不改，不触发券码校验', () => {
    expect(issuePaths(draft({ code: '' }), false)).not.toContain('code');
  });

  it('折扣面额按万分比校验，必须小于 10 折', () => {
    expect(issuePaths(draft({ type: 'discount', value: '10000' }))).toContain('value');
    expect(issuePaths(draft({ type: 'discount', value: '8500' }))).not.toContain('value');
  });

  it('满减面额必须大于 0', () => {
    expect(issuePaths(draft({ type: 'full_cut', value: '0' }))).toContain('value');
    expect(issuePaths(draft({ type: 'full_cut', value: '20' }))).not.toContain('value');
  });

  it('失效时间必须晚于生效时间', () => {
    expect(
      issuePaths(draft({ validFrom: '2026-01-02T00:00', validTo: '2026-01-01T00:00' })),
    ).toContain('validTo');
  });
});

describe('toCouponPayload', () => {
  it('金额元 → 分，折扣万分比原样提交', () => {
    const fullCut = toCouponPayload(
      draft({ type: 'full_cut', value: '20', threshold: '100' }),
      null,
    );
    expect(fullCut.value).toBe(2000);
    expect(fullCut.thresholdCents).toBe(10000);

    const discount = toCouponPayload(draft({ type: 'discount', value: '8500' }), null);
    expect(discount.value).toBe(8500);
  });

  it('编辑态不提交券码，避免存量券集体失效', () => {
    const payload = toCouponPayload(draft({ code: 'NEWCODE1' }), { id: 'c1' } as never);
    expect(payload.code).toBeUndefined();
  });
});
