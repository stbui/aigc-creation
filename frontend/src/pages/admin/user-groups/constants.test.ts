import { describe, expect, it } from 'vitest';

import { EMPTY_DRAFT, groupFormSchema, type GroupDraft } from './constants';
import { toGroupPayload } from './utils';

function draft(patch: Partial<GroupDraft> = {}): GroupDraft {
  return { ...EMPTY_DRAFT, code: 'vip', name: 'VIP 用户', ratioPercent: '95', ...patch };
}

function issuePaths(state: GroupDraft): string[] {
  const result = groupFormSchema.safeParse(state);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('groupFormSchema', () => {
  it('编码必须是小写字母 / 数字 / 下划线 / 短横线', () => {
    expect(issuePaths(draft({ code: 'VIP' }))).toContain('code');
    expect(issuePaths(draft({ code: 'vip' }))).not.toContain('code');
  });

  it('倍率必须在 0~100 之间', () => {
    expect(issuePaths(draft({ ratioPercent: '0' }))).toContain('ratioPercent');
    expect(issuePaths(draft({ ratioPercent: '100' }))).not.toContain('ratioPercent');
  });

  it('关闭全部渠道后必须至少勾选一条', () => {
    expect(issuePaths(draft({ allChannels: false, channelIds: [] }))).toContain('channelIds');
    expect(issuePaths(draft({ allChannels: false, channelIds: ['ch1'] }))).not.toContain(
      'channelIds',
    );
  });

  it('覆盖项的模型编码不能为空', () => {
    const paths = issuePaths(
      draft({
        overrides: [
          { modelKey: ' ', ratioPercent: '100', pointsPerUsd: '1', pointsPerCny: '0.14' },
        ],
      }),
    );
    expect(paths).toContain('overrides');
  });
});

describe('toGroupPayload', () => {
  it('百分比 → 万分比、积分 → 微积分', () => {
    const body = toGroupPayload(
      draft({ ratioPercent: '95', pointsPerUsd: '2', pointsPerCny: '0.14' }),
    );
    expect(body.ratioBasisPoints).toBe(9500);
    expect(body.pointsPerUsdMicrocredits).toBe(2_000_000);
    expect(body.pointsPerCnyMicrocredits).toBe(140_000);
  });

  it('全部渠道可见时清空 channelIds', () => {
    const body = toGroupPayload(draft({ allChannels: true, channelIds: ['ch1'] }));
    expect(body.channelIds).toEqual([]);
  });
});
