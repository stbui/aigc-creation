import { describe, expect, it, vi } from 'vitest';
import type { CloudProviderConfig } from './cloud-storage.config';
import { TencentCosProvider } from './tencent-cos.provider';

/** cos-nodejs-sdk-v5 provider 单测：注入假客户端，只验证参数与错误语义。 */

const CFG: CloudProviderConfig = {
  vendor: 'tencent',
  region: 'ap-guangzhou',
  bucket: 'mybucket-1250000000',
  accessKey: 'SecretId',
  secretKey: 'SecretKey',
  accessMode: 'signed',
  urlExpiresSeconds: 3600,
};

function fakeClient() {
  return {
    getObjectUrl: vi.fn(
      (params: Record<string, unknown>, callback: (e: unknown, d: { Url: string }) => void) => {
        const query = params.QueryString ? `&${String(params.QueryString)}` : '';
        const sign = params.Sign === false ? 'unsigned' : `sign:${params.Expires}`;
        callback(null, { Url: `https://bucket.cos/${String(params.Key)}?${sign}${query}` });
      },
    ),
    putObject: vi.fn(async () => ({})),
    getObject: vi.fn(async (): Promise<any> => ({ Body: Buffer.from('ok') })),
    deleteObject: vi.fn(async () => ({})),
    headObject: vi.fn(async () => ({})),
    getBucket: vi.fn(async () => ({})),
  };
}

describe('TencentCosProvider', () => {
  it('私有桶生成带 Expires 的签名链接，缩略图经 QueryString 附在签名之后', async () => {
    const client = fakeClient();
    const provider = new TencentCosProvider(CFG, client);

    await expect(provider.url('huojue/a.png')).resolves.toBe(
      'https://bucket.cos/huojue/a.png?sign:3600',
    );
    await expect(provider.thumbUrl('huojue/a.png', 640)).resolves.toBe(
      'https://bucket.cos/huojue/a.png?sign:3600&imageMogr2/thumbnail/!640x',
    );
    expect(client.getObjectUrl.mock.calls[1][0]).toMatchObject({
      Bucket: 'mybucket-1250000000',
      Region: 'ap-guangzhou',
      Key: 'huojue/a.png',
      Sign: true,
      Expires: 3600,
      QueryString: 'imageMogr2/thumbnail/!640x',
    });
  });

  it('公共读时直读域名或退化为不签名链接', async () => {
    const client = fakeClient();
    const withDomain = new TencentCosProvider(
      { ...CFG, accessMode: 'public', publicBaseUrl: 'https://cdn.example.com' },
      client,
    );
    await expect(withDomain.url('huojue/a.png')).resolves.toBe(
      'https://cdn.example.com/huojue/a.png',
    );
    await expect(withDomain.thumbUrl('huojue/a.png', 640)).resolves.toBe(
      'https://cdn.example.com/huojue/a.png?imageMogr2/thumbnail/!640x',
    );

    const noDomain = new TencentCosProvider({ ...CFG, accessMode: 'public' }, client);
    await expect(noDomain.url('huojue/a.png')).resolves.toBe(
      'https://bucket.cos/huojue/a.png?unsigned',
    );
  });

  it('put 传 Body / ContentLength / ContentType，get 取回 Body', async () => {
    const client = fakeClient();
    const provider = new TencentCosProvider(CFG, client);

    const payload = Buffer.from('abc');
    await expect(provider.put('huojue/a.png', payload, 'image/png')).resolves.toEqual({
      key: 'huojue/a.png',
      sizeBytes: 3,
      contentType: 'image/png',
    });
    expect(client.putObject).toHaveBeenCalledWith({
      Bucket: 'mybucket-1250000000',
      Region: 'ap-guangzhou',
      Key: 'huojue/a.png',
      Body: payload,
      ContentLength: 3,
      ContentType: 'image/png',
    });

    await expect(provider.get('huojue/a.png')).resolves.toEqual(Buffer.from('ok'));
  });

  it('删除 404 视为成功，其它错误照抛；exists 只认 head 成功', async () => {
    const client = fakeClient();
    const provider = new TencentCosProvider(CFG, client);

    client.deleteObject.mockRejectedValueOnce({ statusCode: 404 });
    await expect(provider.deleteStrict('huojue/a.png')).resolves.toBeUndefined();

    client.deleteObject.mockRejectedValueOnce({ statusCode: 403 });
    await expect(provider.deleteStrict('huojue/a.png')).rejects.toEqual({ statusCode: 403 });

    await expect(provider.exists('huojue/a.png')).resolves.toBe(true);
    client.headObject.mockRejectedValueOnce({ statusCode: 404 });
    await expect(provider.exists('huojue/a.png')).resolves.toBe(false);
  });

  it('只读探测与写探测分别走 getBucket 与读写三步', async () => {
    const client = fakeClient();
    const provider = new TencentCosProvider(CFG, client);

    const readOnly = await provider.probe();
    expect(readOnly.ok).toBe(true);
    expect(client.getBucket).toHaveBeenCalledWith({
      Bucket: 'mybucket-1250000000',
      Region: 'ap-guangzhou',
      MaxKeys: 1,
    });

    const write = await provider.probe({ verifyWrite: true });
    expect(write.ok).toBe(true);
    expect(write.message).toContain('读写正常');
  });

  it('未配 urlExpiresSeconds 时按 SDK 默认 7 天签名', async () => {
    const client = fakeClient();
    await new TencentCosProvider({ ...CFG, urlExpiresSeconds: undefined }, client).url(
      'huojue/a.png',
    );
    expect(client.getObjectUrl.mock.calls[0][0]).toMatchObject({
      Sign: true,
      Expires: 7 * 24 * 3600,
    });
  });

  it('get 返回非 Buffer 时明确报错', async () => {
    const client = fakeClient();
    client.getObject.mockResolvedValueOnce({ Body: 'plain-text' });
    await expect(new TencentCosProvider(CFG, client).get('huojue/a.png')).rejects.toThrow(
      '不是二进制流',
    );
  });

  it('delete 吞掉失败，deleteStrict 才抛出', async () => {
    const client = fakeClient();
    client.deleteObject.mockRejectedValueOnce(new Error('AccessDenied'));
    await expect(
      new TencentCosProvider(CFG, client).delete('huojue/a.png'),
    ).resolves.toBeUndefined();
  });

  it('credentialStatus 只回脱敏 AK 与 COS 域名', () => {
    expect(new TencentCosProvider(CFG, fakeClient()).credentialStatus()).toEqual({
      configured: true,
      masked: '****etId',
      endpoint: 'https://mybucket-1250000000.cos.ap-guangzhou.myqcloud.com',
    });
    expect(
      new TencentCosProvider(
        { ...CFG, publicBaseUrl: 'https://cdn.example.com/' },
        fakeClient(),
      ).credentialStatus().endpoint,
    ).toBe('https://cdn.example.com');
  });

  it('非法 key 在进入 SDK 前就被拒绝', async () => {
    const provider = new TencentCosProvider(CFG, fakeClient());
    await expect(provider.put('../etc/passwd', Buffer.from('x'), 'text/plain')).rejects.toThrow(
      '非法存储 key',
    );
    await expect(provider.exists('/abs.png')).rejects.toThrow('非法存储 key');
  });

  it('只读探测失败时返回 ok=false 并带服务地址', async () => {
    const client = fakeClient();
    client.getBucket.mockRejectedValueOnce({ statusCode: 403, error: { Code: 'AccessDenied' } });
    const result = await new TencentCosProvider(CFG, client).probe();
    expect(result.ok).toBe(false);
    expect(result.message).toContain('连通失败');
    expect(result.message).toContain('https://mybucket-1250000000.cos.ap-guangzhou.myqcloud.com');
  });
});
