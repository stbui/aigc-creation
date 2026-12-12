import { describe, expect, it, vi } from 'vitest';
import { S3CompatibleStorageProvider } from './s3-compatible-storage.provider';

/**
 * S3 兼容后端单测。
 *
 * SDK 按需安装，单测走构造函数注入的
 * client，不联网、不碰真实桶，只验证本后端自己的契约 —— 厂商寻址方式、Region 兜底、
 * 探测语义、凭据脱敏。这里最要紧的是**寻址方式**：市面云 OSS 只认 virtual-host，
 * 一旦回退 path-style 就是 404，所以 base() 与 SDK 参数都得钉住。
 */

function s3Client() {
  const store = new Map<string, Buffer>();
  return {
    store,
    putObject: vi.fn(async (_bucket: string, key: string, data: Buffer) => {
      store.set(key, data);
    }),
    getObject: vi.fn(async (_bucket: string, key: string) => {
      const value = store.get(key);
      return (async function* () {
        yield value ?? Buffer.alloc(0);
      })();
    }),
    removeObject: vi.fn(async (_bucket: string, key: string) => {
      store.delete(key);
    }),
    statObject: vi.fn(async (_bucket: string, key: string) => {
      if (!store.has(key)) throw new Error('not found');
    }),
    listObjectsV2: vi.fn(async () => ({ objects: [] })),
    presignedGetObject: vi.fn(
      (bucket: string, key: string) => `https://${bucket}.cos.example/${key}?sig=1`,
    ),
  };
}

const TENCENT_CFG = {
  vendor: 'tencent',
  region: 'ap-guangzhou',
  accessKey: 'AKIDexample',
  secretKey: '{{SECRET_2i994l6u}}',
  bucket: 'mybucket-1250000000',
};

describe('S3CompatibleStorageProvider', () => {
  it('按厂商推导 virtual-host 地址，并在状态里回显', () => {
    const p = new S3CompatibleStorageProvider(TENCENT_CFG, s3Client());
    const status = p.credentialStatus();

    expect(status.endpoint).toBe('https://mybucket-1250000000.cos.ap-guangzhou.myqcloud.com');
    // 只回末 4 位，其余打码
    expect(status.masked).toMatch(/^\*{4}.{4}$/);
    // 明文密钥绝不出现在状态里
    expect(JSON.stringify(status)).not.toContain(TENCENT_CFG.secretKey);
    expect(JSON.stringify(status)).not.toContain(TENCENT_CFG.accessKey);
  });

  it('手工填写的服务地址优先于厂商推导', () => {
    const p = new S3CompatibleStorageProvider(
      { ...TENCENT_CFG, endpoint: 'cos.ap-guangzhou.internal.myqcloud.com' },
      s3Client(),
    );

    expect(p.credentialStatus().endpoint).toBe(
      'https://mybucket-1250000000.cos.ap-guangzhou.internal.myqcloud.com',
    );
  });

  it('开启路径寻址后桶名落进路径而不是主机名', () => {
    const p = new S3CompatibleStorageProvider(
      { ...TENCENT_CFG, vendor: 'custom', endpoint: 's3.internal.example', pathStyle: true },
      s3Client(),
    );

    expect(p.credentialStatus().endpoint).toBe('https://s3.internal.example/mybucket-1250000000');
  });

  it('厂商地址无法推导且未手填时构造失败并报出原因', () => {
    expect(
      () => new S3CompatibleStorageProvider({ ...TENCENT_CFG, vendor: 'cloudflare' }, s3Client()),
    ).toThrow(/无法从 Region 推导/);
  });

  it('probe 默认只读列对象，verifyWrite 才写探针并清理', async () => {
    const client = s3Client();
    const p = new S3CompatibleStorageProvider(TENCENT_CFG, client);

    const readOnly = await p.probe();
    expect(readOnly.ok).toBe(true);
    expect(readOnly.message).toContain('只读探测');
    expect(readOnly.message).toContain('腾讯云 COS');
    expect(client.putObject).not.toHaveBeenCalled();

    const full = await p.probe({ verifyWrite: true });
    expect(full.ok).toBe(true);
    expect(full.message).toContain('读写正常');
    expect(client.store.size).toBe(0);
  });

  it('探测失败时带出厂商 / Endpoint / Region / Bucket 便于定位', async () => {
    const client = s3Client();
    client.listObjectsV2 = vi.fn(async () => {
      throw new Error('SignatureDoesNotMatch');
    });
    const p = new S3CompatibleStorageProvider(TENCENT_CFG, client);

    const res = await p.probe();

    expect(res.ok).toBe(false);
    expect(res.message).toContain('SignatureDoesNotMatch');
    expect(res.message).toContain('腾讯云 COS');
    expect(res.message).toContain('cos.ap-guangzhou.myqcloud.com');
    expect(res.message).toContain('ap-guangzhou');
    expect(res.message).toContain(TENCENT_CFG.bucket);
  });

  it('put / get / delete / exists 共用同一 key 并拦截非法 key', async () => {
    const client = s3Client();
    const p = new S3CompatibleStorageProvider(TENCENT_CFG, client);
    const data = Buffer.from('s3-payload');

    const res = await p.put('huojue/original/202612/a.png', data, 'image/png');

    expect(res.sizeBytes).toBe(data.byteLength);
    expect((await p.get(res.key)).equals(data)).toBe(true);
    expect(await p.exists(res.key)).toBe(true);
    expect(await p.exists('huojue/original/none.png')).toBe(false);
    await p.delete(res.key);
    expect(client.store.size).toBe(0);
    await expect(p.put('../etc/passwd', data, 'image/png')).rejects.toThrow('非法存储 key');
  });

  it('严格删除把「对象不存在」当成功，真实错误抛出；best-effort 包装吞掉失败', async () => {
    const client = s3Client();
    const p = new S3CompatibleStorageProvider(TENCENT_CFG, client);

    client.removeObject.mockRejectedValueOnce(
      Object.assign(new Error('missing'), { code: 'NoSuchKey' }),
    );
    await expect(p.deleteStrict('original/a.png')).resolves.toBeUndefined();

    client.removeObject.mockRejectedValueOnce(new Error('network down'));
    await expect(p.deleteStrict('original/a.png')).rejects.toThrow('network down');
    await expect(p.delete('original/a.png')).resolves.toBeUndefined();
  });

  it('配置公开域名后 url 直读，不签发预签名', async () => {
    const client = s3Client();
    const p = new S3CompatibleStorageProvider({ ...TENCENT_CFG, publicBaseUrl: 'https://cdn.example.com' }, client);

    expect(await p.url('a/b.png')).toBe('https://cdn.example.com/a/b.png');
    expect(client.presignedGetObject).not.toHaveBeenCalled();
  });
});
