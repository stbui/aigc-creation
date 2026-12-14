import { type CloudProviderConfig, urlExpiresSeconds } from './cloud-storage.config';
import { thumbnailParam } from './image-process';
import type {
  StorageCredentialStatus,
  StorageObject,
  StorageProbeResult,
  StorageProvider,
} from './storage.contract';
import { runCloudProbe } from './storage.probe';
import {
  assertSafeKey,
  cloudCredentialStatus,
  cloudEndpoint,
  publicObjectUrl,
} from './storage.utils';

/**
 * 腾讯云 COS provider —— 官方 `cos-nodejs-sdk-v5`。
 *
 * 链接由 `getObjectUrl` 生成：私有桶带 q-sign 签名；图片处理表达式通过
 * `QueryString` 附在签名之后（SDK 支持的万象用法）。
 */
export class TencentCosProvider implements StorageProvider {
  readonly backend = 's3' as const;
  private client: any;

  constructor(
    private readonly cfg: CloudProviderConfig,
    /** 注入已有 client（单测 / 复用连接）；不传才按需 require SDK */
    client?: unknown,
  ) {
    if (client !== undefined) {
      this.client = client;
      return;
    }
    const COS = require('cos-nodejs-sdk-v5');
    this.client = new COS({
      SecretId: this.cfg.accessKey,
      SecretKey: this.cfg.secretKey,
      Protocol: 'https:',
      ...(this.cfg.sessionToken ? { SecurityToken: this.cfg.sessionToken } : {}),
    });
  }

  private baseParams(key: string) {
    return { Bucket: this.cfg.bucket, Region: this.cfg.region, Key: key };
  }

  /** getObjectUrl 只提供回调式签名入口，这里收敛成 Promise。 */
  private requestUrl(params: Record<string, unknown>): Promise<string> {
    return new Promise((resolve, reject) => {
      this.client.getObjectUrl(params, (error: unknown, data: { Url?: string }) => {
        if (error) reject(error);
        else resolve(String(data?.Url ?? ''));
      });
    });
  }

  async url(key: string): Promise<string> {
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') {
      if (this.cfg.publicBaseUrl) return publicObjectUrl(this.cfg.publicBaseUrl, key);
      return this.requestUrl({ ...this.baseParams(key), Sign: false });
    }
    return this.requestUrl({
      ...this.baseParams(key),
      Sign: true,
      Expires: urlExpiresSeconds(this.cfg),
    });
  }

  /**
   * 预览缩略图地址：万象表达式经 QueryString 附在签名之后。
   *
   * 自己拼查询串会被签名覆盖成无效链接，必须交给 SDK 生成。
   */
  async thumbUrl(key: string, width: number): Promise<string | null> {
    const process = thumbnailParam('tencent', width);
    if (!process) return null;
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') {
      const base = this.cfg.publicBaseUrl
        ? publicObjectUrl(this.cfg.publicBaseUrl, key)
        : await this.requestUrl({ ...this.baseParams(key), Sign: false });
      return `${base}?${process}`;
    }
    return this.requestUrl({
      ...this.baseParams(key),
      Sign: true,
      Expires: urlExpiresSeconds(this.cfg),
      QueryString: process,
    });
  }

  async put(key: string, data: Buffer, contentType: string): Promise<StorageObject> {
    assertSafeKey(key);
    await this.client.putObject({
      ...this.baseParams(key),
      Body: data,
      ContentLength: data.byteLength,
      ContentType: contentType,
    });
    return { key, sizeBytes: data.byteLength, contentType };
  }

  async get(key: string): Promise<Buffer> {
    assertSafeKey(key);
    const result = await this.client.getObject(this.baseParams(key));
    const body = result?.Body;
    if (!Buffer.isBuffer(body)) throw new Error('COS 返回内容不是二进制流');
    return body;
  }

  async delete(key: string): Promise<void> {
    await this.deleteStrict(key).catch(() => undefined);
  }

  async deleteStrict(key: string): Promise<void> {
    assertSafeKey(key);
    try {
      await this.client.deleteObject(this.baseParams(key));
    } catch (error) {
      if (isMissingObject(error)) return;
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    assertSafeKey(key);
    try {
      await this.client.headObject(this.baseParams(key));
      return true;
    } catch {
      return false;
    }
  }

  /** 只读探测列 1 个对象：证明凭据、Region 与桶都可用。 */
  async probe(opts?: { verifyWrite?: boolean }): Promise<StorageProbeResult> {
    return runCloudProbe(
      {
        label: '腾讯云 COS',
        endpoint: this.describe(),
        check: () =>
          this.client.getBucket({ Bucket: this.cfg.bucket, Region: this.cfg.region, MaxKeys: 1 }),
        io: {
          put: (k, d, ct) => this.put(k, d, ct),
          get: (k) => this.get(k),
          remove: (k) => this.client.deleteObject(this.baseParams(k)),
        },
      },
      opts,
    );
  }

  credentialStatus(): StorageCredentialStatus {
    return cloudCredentialStatus(this.cfg, this.describe());
  }

  private describe(): string {
    return cloudEndpoint(
      this.cfg.publicBaseUrl,
      `https://${this.cfg.bucket}.cos.${this.cfg.region}.myqcloud.com`,
    );
  }
}

/** COS 的对象不存在错误：SDK 用 statusCode，部分入口用 error.Code。 */
function isMissingObject(error: unknown): boolean {
  const err = error as {
    statusCode?: number;
    status?: number;
    code?: string;
    error?: { Code?: string };
  };
  const code = String(err?.error?.Code ?? err?.code ?? '');
  const status = err?.statusCode ?? err?.status;
  return code === 'NoSuchKey' || status === 404;
}
