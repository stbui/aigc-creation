import { describe, expect, it, vi } from 'vitest';
import { AliyunOssProvider, buildAliyunClientOptions } from './aliyun-oss.provider';
import type { CloudProviderConfig } from './cloud-storage.config';

/**
 * ali-oss provider 的行为单测：SDK 客户端注入假实现，只验证参数怎么传。
 *
 * 真实签名与缩略图由阿里云联调脚本覆盖（脚本用真实桶跑 put/get/delete 与两条 URL）。
 */

const CFG: CloudProviderConfig = {
  vendor: 'aliyun',
  region: 'oss-cn-guangzhou',
  bucket: '431103-assets',
  accessKey: 'ak',
  secretKey: 'sk',
  accessMode: 'signed',
  publicBaseUrl: 'https://assets.example.com',
  urlExpiresSeconds: 3600,
};

function fakeClient() {
  return {
    signatureUrl: vi.fn((key: string, options: { expires: number; process?: string }) =>
      options.process
        ? `https://signed/${key}?expires=${options.expires}&process=${options.process}`
        : `https://signed/${key}?expires=${options.expires}`,
    ),
    generateObjectUrl: vi.fn(
      (key: string) => `https://431103-assets.oss-cn-guangzhou.aliyuncs.com/${key}`,
    ),
    put: vi.fn(async () => ({})),
    get: vi.fn(async (): Promise<any> => ({ content: Buffer.from('ok') })),
    delete: vi.fn(async () => ({})),
    head: vi.fn(async () => ({ status: 200 })),
    listV2: vi.fn(async () => ({})),
  };
}

describe('buildAliyunClientOptions', () => {
  it('私有桶 + 自定义域名走 cname，请求与签名都落在域名上', () => {
    const options = buildAliyunClientOptions(CFG);
    expect(options.endpoint).toBe('https://assets.example.com');
    expect(options.cname).toBe(true);
    expect(options.bucket).toBe('431103-assets');
    expect(options.region).toBe('oss-cn-guangzhou');
  });

  it('公共读不套 cname，私有桶没配域名时不改 endpoint', () => {
    expect(buildAliyunClientOptions({ ...CFG, accessMode: 'public' }).cname).toBeUndefined();
    expect(buildAliyunClientOptions({ ...CFG, publicBaseUrl: undefined }).endpoint).toBeUndefined();
  });

  it('STS 临时凭证透传为 stsToken', () => {
    expect(buildAliyunClientOptions({ ...CFG, sessionToken: 'sts-1' }).stsToken).toBe('sts-1');
  });
});

describe('AliyunOssProvider', () => {
  it('私有桶 url / thumbUrl 都交给 SDK 签名，处理参数随签名一起下发', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);

    await expect(provider.url('huojue/a.png')).resolves.toBe(
      'https://signed/huojue/a.png?expires=3600',
    );
    await expect(provider.thumbUrl('huojue/a.png', 640)).resolves.toBe(
      'https://signed/huojue/a.png?expires=3600&process=image/resize,w_640',
    );
  });

  it('公共读时直读域名，无域名回落 SDK 生成地址，缩略图追加处理参数', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider({ ...CFG, accessMode: 'public' }, client);

    await expect(provider.url('huojue/a.png')).resolves.toBe(
      'https://assets.example.com/huojue/a.png',
    );
    await expect(provider.thumbUrl('huojue/a.png', 640)).resolves.toBe(
      'https://assets.example.com/huojue/a.png?x-oss-process=image%2Fresize%2Cw_640',
    );

    const noDomain = new AliyunOssProvider(
      { ...CFG, accessMode: 'public', publicBaseUrl: undefined },
      client,
    );
    await expect(noDomain.url('huojue/a.png')).resolves.toBe(
      'https://431103-assets.oss-cn-guangzhou.aliyuncs.com/huojue/a.png',
    );
  });

  it('put 带 Content-Type，get 返回二进制，删除不存在的对象视为成功', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);

    const stored = await provider.put('huojue/a.png', Buffer.from('abc'), 'image/png');
    expect(stored).toEqual({ key: 'huojue/a.png', sizeBytes: 3, contentType: 'image/png' });
    expect(client.put).toHaveBeenCalledWith('huojue/a.png', Buffer.from('abc'), {
      mime: 'image/png',
    });

    await expect(provider.get('huojue/a.png')).resolves.toEqual(Buffer.from('ok'));

    client.delete.mockRejectedValueOnce({ code: 'NoSuchKey' });
    await expect(provider.deleteStrict('huojue/a.png')).resolves.toBeUndefined();

    client.delete.mockRejectedValueOnce(new Error('AccessDenied'));
    await expect(provider.deleteStrict('huojue/a.png')).rejects.toThrow('AccessDenied');
  });

  it('exists 走 head，404 视为不存在', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);
    await expect(provider.exists('huojue/a.png')).resolves.toBe(true);

    client.head.mockRejectedValueOnce({ status: 404 });
    await expect(provider.exists('huojue/a.png')).resolves.toBe(false);
  });

  it('只读探测列 1 个对象，写探测走 put/get/delete 三步', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);

    const readOnly = await provider.probe();
    expect(readOnly.ok).toBe(true);
    expect(client.listV2).toHaveBeenCalledWith({ 'max-keys': 1 });
    expect(client.put).not.toHaveBeenCalled();

    const write = await provider.probe({ verifyWrite: true });
    expect(write.ok).toBe(true);
    expect(write.message).toContain('读写正常');
  });

  it('非法 key 在进入 SDK 前就被拒绝', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);
    await expect(provider.put('../etc/passwd', Buffer.from('x'), 'text/plain')).rejects.toThrow(
      '非法存储 key',
    );
    await expect(provider.url('/abs.png')).rejects.toThrow('非法存储 key');
  });

  it('未配 urlExpiresSeconds 时按 SDK 默认 7 天签名', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider({ ...CFG, urlExpiresSeconds: undefined }, client);
    await provider.url('huojue/a.png');
    expect(client.signatureUrl).toHaveBeenCalledWith('huojue/a.png', { expires: 7 * 24 * 3600 });
  });

  it('宽度越界时 thumbUrl 返回 null，且不向 SDK 签名', async () => {
    const client = fakeClient();
    const provider = new AliyunOssProvider(CFG, client);
    await expect(provider.thumbUrl('huojue/a.png', 8)).resolves.toBeNull();
    await expect(provider.thumbUrl('huojue/a.png', 4097)).resolves.toBeNull();
    expect(client.signatureUrl).not.toHaveBeenCalled();
  });

  it('get 返回非 Buffer 时明确报错，不把对象当字符串下发', async () => {
    const client = fakeClient();
    client.get.mockResolvedValueOnce({ content: 'plain-text' });
    await expect(new AliyunOssProvider(CFG, client).get('huojue/a.png')).rejects.toThrow(
      '不是二进制流',
    );
  });

  it('delete 吞掉失败，deleteStrict 才把错误抛给调用方', async () => {
    const client = fakeClient();
    client.delete.mockRejectedValueOnce(new Error('AccessDenied'));
    await expect(
      new AliyunOssProvider(CFG, client).delete('huojue/a.png'),
    ).resolves.toBeUndefined();
  });

  it('credentialStatus 只回脱敏 AK 与服务地址', () => {
    const status = new AliyunOssProvider(CFG, fakeClient()).credentialStatus();
    expect(status).toEqual({
      configured: true,
      masked: '****',
      endpoint: 'https://assets.example.com',
    });
  });

  it('未配自定义域名时按 Region 推导 OSS 域名，oss- 前缀不重复', () => {
    const endpointOf = (cfg: CloudProviderConfig) =>
      new AliyunOssProvider(cfg, fakeClient()).credentialStatus().endpoint;
    expect(endpointOf({ ...CFG, publicBaseUrl: undefined })).toBe(
      'https://431103-assets.oss-cn-guangzhou.aliyuncs.com',
    );
    expect(endpointOf({ ...CFG, publicBaseUrl: undefined, region: 'cn-hangzhou' })).toBe(
      'https://431103-assets.oss-cn-hangzhou.aliyuncs.com',
    );
    expect(endpointOf({ ...CFG, publicBaseUrl: 'https://assets.example.com///' })).toBe(
      'https://assets.example.com',
    );
  });

  it('只读探测失败时返回 ok=false 并带服务地址，不抛给调用方', async () => {
    const client = fakeClient();
    client.listV2.mockRejectedValueOnce(new Error('InvalidAccessKeyId'));
    const result = await new AliyunOssProvider(CFG, client).probe();
    expect(result.ok).toBe(false);
    expect(result.message).toContain('InvalidAccessKeyId');
    expect(result.message).toContain('https://assets.example.com');
  });
});
