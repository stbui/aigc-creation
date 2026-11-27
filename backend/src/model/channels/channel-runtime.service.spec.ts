import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_HTTP_TIMEOUT_MS, DEFAULT_MEDIA_TIMEOUT_MS } from '../protocol/timeout.config';
import { ChannelRuntimeService } from './channel-runtime.service';

function modelRow() {
  return {
    id: 'model-1',
    channelId: 'channel-1',
    modelKey: 'gpt-image-1',
    providerModelKey: '',
    capability: 'image',
    protocol: 'openai-image',
    enabled: true,
    deletedAt: null,
  };
}

function channelRow() {
  return {
    id: 'channel-1',
    name: '渠道 1',
    baseUrl: 'https://upstream.example.com',
    apiKey: 'cipher-text',
    secretKey: '',
    headersJson: '',
    proxyUrl: '',
    concurrencyLimit: 0,
    enabled: true,
    deletedAt: null,
  };
}

function setup(values: Record<string, unknown>, rows: { model?: unknown; channel?: unknown } = {}) {
  const prisma = {
    channelModel: { findUnique: vi.fn().mockResolvedValue(rows.model ?? modelRow()) },
    modelChannel: { findUnique: vi.fn().mockResolvedValue(rows.channel ?? channelRow()) },
  };
  return new ChannelRuntimeService(
    prisma as never,
    { decrypt: (value: string) => value } as never,
    { resolve: () => ({ id: 'openai-image' }) } as never,
    { get: (key: string) => values[key] } as never,
  );
}

describe('ChannelRuntimeService 的超时装配', () => {
  /*
   * 回归哨兵。此前 runtime.timeoutMs 写死 5 分钟常量，`MODEL_HTTP_TIMEOUT_MS`
   * 与 `MODEL_MEDIA_TIMEOUT_MS` 在 ENV_SPECS、四份 env 与两份文档里都有声明，
   * 却没有任何消费点 —— 运营改环境变量既不报错也不生效。因此这里断言的是
   * 「等于配置值」而不是「等于某个常量」：常量一旦复活，本用例立刻变红。
   */
  it('超时取自配置树，请求与素材下载各用各的预算', async () => {
    const execution = await setup({
      'model.httpTimeoutMs': 11_000,
      'model.mediaTimeoutMs': 22_000,
    }).prepare('model-1');

    expect(execution.runtime.timeoutMs).toBe(11_000);
    expect(execution.runtime.mediaTimeoutMs).toBe(22_000);
  });

  it('两次不同配置得到不同超时（历史上恒为同一个写死值）', async () => {
    const short = await setup({
      'model.httpTimeoutMs': 1_000,
      'model.mediaTimeoutMs': 1_000,
    }).prepare('model-1');
    const long = await setup({
      'model.httpTimeoutMs': 9_000,
      'model.mediaTimeoutMs': 9_000,
    }).prepare('model-1');

    expect(short.runtime.timeoutMs).toBe(1_000);
    expect(long.runtime.timeoutMs).toBe(9_000);
  });

  /*
   * 配置缺失（不完整的注入）不得退化成 0 / undefined —— 出站层会把 undefined
   * 当成 60s（`outbound.ts` 的 `options.timeoutMs ?? 60_000`），比默认值短得多。
   * 数值本身由 `timeout.config.spec.ts` 对账 ENV_SPECS，这里只验「确实回落到它」。
   */
  it('配置缺失时回落默认值而不是 undefined', async () => {
    const execution = await setup({}).prepare('model-1');

    expect(execution.runtime.timeoutMs).toBe(DEFAULT_HTTP_TIMEOUT_MS);
    expect(execution.runtime.mediaTimeoutMs).toBe(DEFAULT_MEDIA_TIMEOUT_MS);
  });

  it('渠道停用仍在读超时之前抛出（可安全切线）', async () => {
    const service = setup(
      { 'model.httpTimeoutMs': 11_000 },
      { channel: { ...channelRow(), enabled: false } },
    );

    await expect(service.prepare('model-1')).rejects.toMatchObject({
      name: 'ChannelUnavailableError',
    });
  });
});
