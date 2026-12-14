import type { CloudProviderConfig } from './cloud-storage.config';
import { thumbnailParam } from './image-process';
import type { StorageObject, StorageProvider } from './storage.contract';
import { probeFailureMessage, verifyWriteProbe } from './storage.probe';
import { assertSafeKey, maskSecret, publicObjectUrl } from './storage.utils';

/** 阿里云 SDK 的预签名默认有效期：7 天。 */
const DEFAULT_URL_EXPIRES_SECONDS = 7 * 24 * 3600;

/**
 * 阿里云 OSS provider —— 官方 `ali-oss` SDK。
 *
 * 私有桶填了绑定到桶的自定义域名时以 `cname` 模式构造：请求与签名都落在该
 * 域名上，链接不再暴露 OSS 域名。图片处理参数由 `signatureUrl` 的 `process`
 * 选项并入签名，桶可以保持私有。
 */
export class AliyunOssProvider implements StorageProvider {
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
    const OSS = require('ali-oss');
    this.client = new OSS(buildAliyunClientOptions(this.cfg));
  }

  private expires(): number {
    return this.cfg.urlExpiresSeconds ?? DEFAULT_URL_EXPIRES_SECONDS;
  }

  /** 公共读时的直读地址：有域名用域名，否则用 SDK 给出的 OSS 域名 */
  private publicUrl(key: string): string {
    return this.cfg.publicBaseUrl
      ? publicObjectUrl(this.cfg.publicBaseUrl, key)
      : this.client.generateObjectUrl(key);
  }

  async url(key: string): Promise<string> {
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') return this.publicUrl(key);
    return this.client.signatureUrl(key, { expires: this.expires() });
  }

  /**
   * 预览缩略图地址：处理参数交给 SDK 并入签名。
   *
   * 参数签名后才有效，自己往链接末尾拼 `x-oss-process` 会破坏签名。
   */
  async thumbUrl(key: string, width: number): Promise<string | null> {
    const process = thumbnailParam('aliyun', width);
    if (!process) return null;
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') {
      return `${this.publicUrl(key)}?x-oss-process=${encodeURIComponent(process)}`;
    }
    return this.client.signatureUrl(key, { expires: this.expires(), process });
  }

  async put(key: string, data: Buffer, contentType: string): Promise<StorageObject> {
    assertSafeKey(key);
    await this.client.put(key, data, { mime: contentType });
    return { key, sizeBytes: data.byteLength, contentType };
  }

  async get(key: string): Promise<Buffer> {
    assertSafeKey(key);
    const result = await this.client.get(key);
    const content = result?.content;
    if (!Buffer.isBuffer(content)) throw new Error('OSS 返回内容不是二进制流');
    return content;
  }

  async delete(key: string): Promise<void> {
    await this.deleteStrict(key).catch(() => undefined);
  }

  async deleteStrict(key: string): Promise<void> {
    assertSafeKey(key);
    try {
      await this.client.delete(key);
    } catch (error) {
      if (isMissingObject(error)) return;
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    assertSafeKey(key);
    try {
      const result = await this.client.head(key);
      return result?.status === 200;
    } catch {
      return false;
    }
  }

  /**
   * 只读探测列 1 个对象：同时证明凭据有效、Region 正确、桶可达。
   * 不用 `bucketExists` —— 按前缀授权的子账号没有 ListBucket 权限，会误报不可用。
   */
  async probe(opts?: { verifyWrite?: boolean }) {
    const t0 = Date.now();
    try {
      await this.client.listV2({ 'max-keys': 1 });
      const base = `连通正常 · 阿里云 OSS · ${this.describe()}`;
      if (!opts?.verifyWrite) {
        return { ok: true, message: `${base}（只读探测）`, latencyMs: Date.now() - t0 };
      }
      const detail = await verifyWriteProbe({
        put: (k, d, ct) => this.put(k, d, ct),
        get: (k) => this.get(k),
        remove: (k) => this.client.delete(k),
      });
      return { ok: true, message: `${base} · ${detail}`, latencyMs: Date.now() - t0 };
    } catch (error) {
      return {
        ok: false,
        message: `连通失败: ${probeFailureMessage(error)}（${this.describe()}）`,
      };
    }
  }

  credentialStatus() {
    return {
      configured: true,
      masked: maskSecret(this.cfg.accessKey),
      endpoint: this.describe(),
    };
  }

  /** 服务地址描述：优先展示自定义域名，其次按 Region 推导的 OSS 域名 */
  private describe(): string {
    if (this.cfg.publicBaseUrl) return this.cfg.publicBaseUrl.replace(/\/+$/, '');
    return `https://${this.cfg.bucket}.${this.ossHost()}`;
  }

  private ossHost(): string {
    const region = String(this.cfg.region ?? '').trim();
    return region.startsWith('oss-') ? `${region}.aliyuncs.com` : `oss-${region}.aliyuncs.com`;
  }
}

/**
 * ali-oss 的构造参数。
 *
 * 私有桶 + 绑定到桶的自定义域名时用 `cname`：SDK 把请求 URL 与 V1 签名都算在
 * 该域名上（canonical resource 仍是 /<bucket>/<key>），链接不再暴露 OSS 域名。
 */
export function buildAliyunClientOptions(cfg: CloudProviderConfig) {
  const domain = cfg.accessMode === 'signed' ? cfg.publicBaseUrl?.replace(/\/+$/, '') : undefined;
  return {
    region: cfg.region,
    accessKeyId: cfg.accessKey,
    accessKeySecret: cfg.secretKey,
    bucket: cfg.bucket,
    secure: true,
    ...(cfg.sessionToken ? { stsToken: cfg.sessionToken } : {}),
    ...(domain ? { endpoint: domain, cname: true } : {}),
  };
}

/** OSS 的对象不存在错误：不同入口分别给 code / status。 */
function isMissingObject(error: unknown): boolean {
  const err = error as { code?: string; status?: number; statusCode?: number };
  const code = String(err?.code ?? '');
  const status = err?.status ?? err?.statusCode;
  return code === 'NoSuchKey' || code === 'NoSuchObject' || status === 404;
}
