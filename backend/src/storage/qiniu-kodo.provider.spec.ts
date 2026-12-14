import { describe, expect, it, vi } from 'vitest';
import type { CloudProviderConfig } from './cloud-storage.config';
import { QiniuKodoProvider } from './qiniu-kodo.provider';

/** qiniu provider 单测：注入假 SDK 命名空间与假 fetch。 */

const CFG: CloudProviderConfig = {
  vendor: 'qiniu',
  bucket: 'huojue',
  accessKey: 'ak',
  secretKey: 'sk',
  accessMode: 'signed',
  publicBaseUrl: 'https://assets.example.com',
  urlExpiresSeconds: 3600,
};

function fakeQiniu() {
  const bucketManager = {
    publicDownloadUrl: vi.fn((domain: string, key: string) => `${domain}/${key}`),
    privateDownloadUrl: vi.fn((domain: string, key: string, deadline: number) => {
      const sep = key.includes('?') ? '&' : '?';
      return `${domain}/${key}${sep}e=${deadline}&token=t`;
    }),
    delete: vi.fn(async () => ({ resp: { statusCode: 200 } })),
    stat: vi.fn(async () => ({ resp: { statusCode: 200 } })),
    listPrefix: vi.fn(
      async (): Promise<any> => ({ resp: { statusCode: 200 }, data: { items: [] } }),
    ),
  };
  const uploader = { put: vi.fn(async (): Promise<any> => ({ resp: { statusCode: 200 } })) };
  const qiniu = {
    auth: {
      digest: {
        Mac: class {
          constructor(
            public ak: string,
            public sk: string,
          ) {}
        },
      },
    },
    conf: {
      Config: class {
        constructor(public options: Record<string, unknown>) {}
      },
    },
    rs: {
      BucketManager: class {
        constructor() {
          return bucketManager as unknown as this;
        }
      },
      PutPolicy: class {
        constructor(public options: { scope: string }) {}
        uploadToken() {
          return `token-for-${this.options.scope}`;
        }
      },
    },
    form_up: {
      FormUploader: class {
        constructor() {
          return uploader as unknown as this;
        }
      },
      PutExtra: class {
        constructor(
          public fname: string | undefined,
          public params: Record<string, string>,
          public mimeType: string | undefined,
        ) {}
      },
    },
  };
  return { qiniu, bucketManager, uploader };
}

describe('QiniuKodoProvider', () => {
  it('缺少绑定域名时构造即失败：七牛链接只能基于空间域名', () => {
    expect(() => new QiniuKodoProvider({ ...CFG, publicBaseUrl: undefined }, fakeQiniu())).toThrow(
      '访问域名',
    );
  });

  it('私有空间签名链接带 token，缩略图表达式随文件名一起进签名', async () => {
    const deps = fakeQiniu();
    const provider = new QiniuKodoProvider(CFG, deps);

    const url = await provider.url('huojue/a.png');
    expect(url).toMatch(/^https:\/\/assets\.example\.com\/huojue\/a\.png\?e=\d+&token=t$/);

    await provider.thumbUrl('huojue/a.png', 640);
    expect(deps.bucketManager.privateDownloadUrl).toHaveBeenLastCalledWith(
      'https://assets.example.com',
      'huojue/a.png?imageView2/2/w/640',
      expect.any(Number),
    );
  });

  it('公共空间直接拼域名，缩略图追加表达式', async () => {
    const deps = fakeQiniu();
    const provider = new QiniuKodoProvider({ ...CFG, accessMode: 'public' }, deps);

    await expect(provider.url('huojue/a.png')).resolves.toBe(
      'https://assets.example.com/huojue/a.png',
    );
    await expect(provider.thumbUrl('huojue/a.png', 640)).resolves.toBe(
      'https://assets.example.com/huojue/a.png?imageView2/2/w/640',
    );
  });

  it('put 用 key 级上传凭证，get 按签出的链接下载', async () => {
    const deps = fakeQiniu();
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1, 2, 3])));
    const provider = new QiniuKodoProvider(CFG, {
      ...deps,
      fetch: fetchMock as unknown as typeof fetch,
    });

    await expect(provider.put('huojue/a.png', Buffer.from('abc'), 'image/png')).resolves.toEqual({
      key: 'huojue/a.png',
      sizeBytes: 3,
      contentType: 'image/png',
    });
    expect(deps.uploader.put).toHaveBeenCalledWith(
      'token-for-huojue:huojue/a.png',
      'huojue/a.png',
      Buffer.from('abc'),
      expect.objectContaining({ mimeType: 'image/png' }),
    );

    const body = await provider.get('huojue/a.png');
    expect(Array.from(body)).toEqual([1, 2, 3]);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('token=t'));
  });

  it('612 表示文件不存在：删除视为成功，exists 返回 false', async () => {
    const deps = fakeQiniu();
    const provider = new QiniuKodoProvider(CFG, deps);

    deps.bucketManager.delete.mockResolvedValueOnce({ resp: { statusCode: 612 } });
    await expect(provider.deleteStrict('huojue/a.png')).resolves.toBeUndefined();

    deps.bucketManager.stat.mockResolvedValueOnce({ resp: { statusCode: 612 } });
    await expect(provider.exists('huojue/a.png')).resolves.toBe(false);

    deps.bucketManager.stat.mockResolvedValueOnce({ resp: { statusCode: 200 } });
    await expect(provider.exists('huojue/a.png')).resolves.toBe(true);
  });

  it('探测先列 1 个文件，写探测后才上传', async () => {
    const deps = fakeQiniu();
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([111, 107])));
    const provider = new QiniuKodoProvider(CFG, {
      ...deps,
      fetch: fetchMock as unknown as typeof fetch,
    });

    const readOnly = await provider.probe();
    expect(readOnly.ok).toBe(true);
    expect(deps.bucketManager.listPrefix).toHaveBeenCalledWith('huojue', { limit: 1 });
    expect(deps.uploader.put).not.toHaveBeenCalled();

    const write = await provider.probe({ verifyWrite: true });
    expect(write.ok).toBe(true);
    expect(write.message).toContain('读写正常');
  });

  it('下载凭证默认 7 天，可用 urlExpiresSeconds 收窄', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    try {
      const now = Math.floor(Date.now() / 1000);
      const deps = fakeQiniu();
      await new QiniuKodoProvider({ ...CFG, urlExpiresSeconds: undefined }, deps).url(
        'huojue/a.png',
      );
      expect(deps.bucketManager.privateDownloadUrl.mock.calls[0][2]).toBe(now + 7 * 24 * 3600);

      deps.bucketManager.privateDownloadUrl.mockClear();
      await new QiniuKodoProvider(CFG, deps).url('huojue/a.png');
      expect(deps.bucketManager.privateDownloadUrl.mock.calls[0][2]).toBe(now + 3600);
    } finally {
      vi.useRealTimers();
    }
  });

  it('上传返回非 200 时抛错并带状态码', async () => {
    const deps = fakeQiniu();
    deps.uploader.put.mockResolvedValueOnce({
      resp: { statusCode: 631 },
      data: { error: 'no such bucket' },
    });
    await expect(
      new QiniuKodoProvider(CFG, deps).put('huojue/a.png', Buffer.from('abc'), 'image/png'),
    ).rejects.toThrow('七牛上传失败: HTTP 631 · no such bucket');
  });

  it('exists 只把 612 当不存在，其它错误必须抛出', async () => {
    const deps = fakeQiniu();
    deps.bucketManager.stat.mockResolvedValueOnce({ resp: { statusCode: 401 } });
    await expect(new QiniuKodoProvider(CFG, deps).exists('huojue/a.png')).rejects.toThrow(
      '七牛查询失败: HTTP 401',
    );
  });

  it('delete 吞掉失败，deleteStrict 才抛出', async () => {
    const deps = fakeQiniu();
    deps.bucketManager.delete.mockResolvedValueOnce({ resp: { statusCode: 401 } });
    await expect(new QiniuKodoProvider(CFG, deps).delete('huojue/a.png')).resolves.toBeUndefined();
  });

  it('get 在 HTTP 非 2xx 时抛出，不把错误页当对象返回', async () => {
    const deps = fakeQiniu();
    const fetchMock = vi.fn(async () => new Response('denied', { status: 403 }));
    const provider = new QiniuKodoProvider(CFG, {
      ...deps,
      fetch: fetchMock as unknown as typeof fetch,
    });
    await expect(provider.get('huojue/a.png')).rejects.toThrow('七牛下载失败: HTTP 403');
  });

  it('credentialStatus 只回脱敏 AK 与绑定域名', () => {
    expect(new QiniuKodoProvider(CFG, fakeQiniu()).credentialStatus()).toEqual({
      configured: true,
      masked: '****',
      endpoint: 'https://assets.example.com',
    });
  });

  it('非法 key 在进入 SDK 前就被拒绝', async () => {
    const provider = new QiniuKodoProvider(CFG, fakeQiniu());
    await expect(provider.put('../etc/passwd', Buffer.from('x'), 'text/plain')).rejects.toThrow(
      '非法存储 key',
    );
  });

  it('只读探测在列举非 200 时返回 ok=false 并带域名', async () => {
    const deps = fakeQiniu();
    deps.bucketManager.listPrefix.mockResolvedValueOnce({
      resp: { statusCode: 401 },
      data: { error: 'bad token' },
    });
    const result = await new QiniuKodoProvider(CFG, deps).probe();
    expect(result.ok).toBe(false);
    expect(result.message).toContain('七牛列举失败: HTTP 401');
    expect(result.message).toContain('https://assets.example.com');
  });
});
