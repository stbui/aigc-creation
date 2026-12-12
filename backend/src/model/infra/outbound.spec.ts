import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { configureOutboundPolicy, outboundRequest, resolveOutboundHost } from './outbound';

describe('resolveOutboundHost 的 IPv6 保留网段', () => {
  it('自定义中转拒绝 discard-only 100::/64', async () => {
    await expect(resolveOutboundHost('100::1', true)).rejects.toMatchObject({ code: 'blocked_host' });
  });

  it('自定义中转拒绝文档网段 2001:db8::/32', async () => {
    await expect(resolveOutboundHost('2001:db8::1', true)).rejects.toMatchObject({ code: 'blocked_host' });
  });

  it('自定义中转仍拒绝 IPv4-mapped loopback', async () => {
    await expect(resolveOutboundHost('::ffff:127.0.0.1', true)).rejects.toMatchObject({ code: 'blocked_host' });
  });

  it('普通出站不把保留网段当成私网（严格模式才拒绝）', async () => {
    await expect(resolveOutboundHost('100::1', false)).resolves.toEqual(['100::1']);
  });
});

describe('outboundRequest 直连连接复用', () => {
  it('同一主机连续请求复用同一条连接', async () => {
    // 回环假上游只在显式放行私网时可用（本地联调开关）
    configureOutboundPolicy({ allowPrivateUpstreams: true });
    const remotePorts = new Set<number>();
    const server = createServer((request, response) => {
      const port = request.socket.remotePort;
      if (port) remotePorts.add(port);
      response.setHeader('Connection', 'keep-alive');
      response.end('ok');
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/poll`;
    try {
      await expect(outboundRequest(url)).resolves.toMatchObject({ status: 200, text: 'ok' });
      await expect(outboundRequest(url)).resolves.toMatchObject({ status: 200, text: 'ok' });

      expect(remotePorts.size).toBe(1);
    } finally {
      configureOutboundPolicy({ allowPrivateUpstreams: false });
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
