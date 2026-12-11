import { afterEach, describe, expect, it, vi } from 'vitest';

const { outboundRequest } = vi.hoisted(() => ({ outboundRequest: vi.fn() }));

vi.mock('../../model/infra/outbound', () => ({ outboundRequest }));

import { getJsonPublic, postForm } from './oauth-http';

describe('OAuth HTTP 出站边界', () => {
  afterEach(() => outboundRequest.mockReset());

  it('所有 OAuth 请求都经过统一 outboundRequest', async () => {
    outboundRequest.mockResolvedValue({
      status: 200,
      headers: { 'content-type': 'application/json' },
      body: Buffer.from('{"ok":true}'),
      text: '{"ok":true}',
    });

    await expect(getJsonPublic('https://provider.example/userinfo')).resolves.toEqual({ ok: true });
    expect(outboundRequest).toHaveBeenCalledWith(
      'https://provider.example/userinfo',
      expect.objectContaining({ method: 'GET', timeoutMs: 15_000, maxBodyBytes: 512 * 1024 }),
    );
  });

  it('不直接调用全局 fetch，私网拒绝由 outboundRequest 负责', async () => {
    outboundRequest.mockRejectedValue(new Error('不允许访问本机、内网或链路本地地址'));
    await expect(postForm('http://169.254.169.254/latest', { code: 'x' })).rejects.toThrow('内网');
    expect(outboundRequest).toHaveBeenCalledOnce();
  });
});
