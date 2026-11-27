import { describe, expect, it } from 'vitest';

import { ENV_SPECS } from '../../config/env.validation';
import {
  DEFAULT_HTTP_TIMEOUT_MS,
  DEFAULT_MEDIA_TIMEOUT_MS,
  readChannelTimeouts,
} from './timeout.config';

/** 只实现 `readChannelTimeouts` 用到的那一段 ConfigService */
function fakeConfig(values: Record<string, unknown>) {
  return { get: (key: string) => values[key] } as never;
}

/** 按 key 取 ENV_SPECS 的声明默认值 */
function specDefault(key: string): number | undefined {
  const entries = ENV_SPECS as unknown as Array<{ key: string; def: unknown }>;
  return entries.find((item) => item.key === key)?.def as number | undefined;
}

describe('readChannelTimeouts', () => {
  it('读配置树的两条超时，不再写死常量', () => {
    const timeouts = readChannelTimeouts(
      fakeConfig({ 'model.httpTimeoutMs': 45_000, 'model.mediaTimeoutMs': 90_000 }),
    );
    expect(timeouts).toEqual({ requestMs: 45_000, mediaMs: 90_000 });
  });

  it('配置缺失或非正数时回落默认值（不产生 NaN / 0 超时）', () => {
    for (const bad of [undefined, 0, -1, Number.NaN, '120000']) {
      expect(
        readChannelTimeouts(
          fakeConfig({ 'model.httpTimeoutMs': bad, 'model.mediaTimeoutMs': bad }),
        ),
      ).toEqual({
        requestMs: DEFAULT_HTTP_TIMEOUT_MS,
        mediaMs: DEFAULT_MEDIA_TIMEOUT_MS,
      });
    }
  });

  /*
   * 本 bug 的根因是「一份写死的常量 + 一份没人读的声明」。回落值与 ENV_SPECS
   * 的 def 必须同数，否则 env 缺省时又会回到两份事实源。
   */
  it('回落值与 ENV_SPECS 声明的默认值逐字一致', () => {
    expect(DEFAULT_HTTP_TIMEOUT_MS).toBe(specDefault('model.httpTimeoutMs'));
    expect(DEFAULT_MEDIA_TIMEOUT_MS).toBe(specDefault('model.mediaTimeoutMs'));
  });
});
