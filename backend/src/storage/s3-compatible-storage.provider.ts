import type { StorageObject, StorageProvider } from './storage.contract';
import { probeFailureMessage, verifyWriteProbe } from './storage.probe';
import { assertSafeKey, maskSecret, publicObjectUrl } from './storage.utils';
import { findS3Vendor, resolveS3Endpoint } from './s3-vendors';

export interface S3CompatibleProviderConfig {
  /** 厂商标识，见 s3-vendors.ts；仅用于诊断文案与 Region 兜底 */
  vendor: string;
  /** 云厂商 Region，参与 SigV4 签名域 */
  region: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  /** 手工填写的服务主机名；配置后优先于厂商 + Region 推导 */
  endpoint?: string;
  /** STS 临时凭证（阿里云 / 腾讯云 / AWS 都支持） */
  sessionToken?: string;
  /** CDN / 自定义公开域名：配置后预览走直读，不签名 */
  publicBaseUrl?: string;
  /** 预签名有效期（秒）；留空沿用 SDK 默认 7 天 */
  urlExpiresSeconds?: number;
  /**
   * 寻址方式。公有云（COS / OBS / Kodo / TOS）只认 virtual-host，
   * 自建 MinIO / Ceph 常需要 path-style，因此必须可配而不是写死。
   */
  pathStyle?: boolean;
}

/**
 * S3 兼容后端 —— 市面主流对象存储的统一入口。
 *
 * 与 minio 后端的区别：minio 面向**自建**服务（默认 9000 端口、path-style 寻址、
 * 无 STS），而公有云要求 443 + virtual-host + 带 Region 的 SigV4。用 minio 后端
 * 连云上 COS 会在寻址这一步就拿到 404，所以这里按公有云的正确默认另建一个 provider，
 * 底层复用同一个 minio SDK（S3 协议实现），只是参数口径不同。
 *
 * 复用 SDK 而非引入 @aws-sdk/client-s3：后者是十几个包的体积，且按需 require 的
 * 约定（见 storage.contract.ts）只需要一个已验证可用的 S3 实现。
 */
export class S3CompatibleStorageProvider implements StorageProvider {
  readonly backend = 's3' as const;
  private client: any;
  private bucket: string;
  /** 解析后的服务主机名，供探测与脱敏状态展示 */
  private readonly host: string;
  private readonly resolvedRegion: string;

  constructor(
    private readonly cfg: S3CompatibleProviderConfig,
    /** 注入已有 client（单测 / 复用连接池）；不传才按需 require SDK */
    client?: unknown,
  ) {
    const resolved = resolveS3Endpoint({
      vendor: cfg.vendor,
      region: cfg.region,
      endpoint: cfg.endpoint,
    });
    if (resolved.error || !resolved.host) {
      throw new Error(resolved.error || '无法确定对象存储服务地址');
    }
    this.host = resolved.host;
    this.resolvedRegion = resolved.region || cfg.region;
    this.bucket = cfg.bucket;
    if (client !== undefined) {
      this.client = client;
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Client } = require('minio');
    this.client = new Client({
      endPoint: this.host,
      // 公有云一律 443；显式传 0 让 SDK 按协议取默认端口，避免拼出 :443 的可读性问题
      port: 0,
      useSSL: true,
      accessKey: cfg.accessKey,
      secretKey: cfg.secretKey,
      region: this.resolvedRegion,
      // SDK 默认 pathStyle=true，那是为自建 MinIO 定的；公有云必须 virtual-host
      pathStyle: cfg.pathStyle === true,
      ...(cfg.sessionToken ? { sessionToken: cfg.sessionToken } : {}),
    });
  }

  /** 厂商中文名，未登记厂商回落通用文案。 */
  private vendorLabel(): string {
    return findS3Vendor(this.cfg.vendor)?.label ?? 'S3 兼容';
  }

  /** 对象基址：virtual-host 把桶放主机名前，path-style 放路径里 —— 与 SDK 实际请求一致。 */
  private base(): string {
    return this.cfg.pathStyle
      ? `https://${this.host}/${this.bucket}`
      : `https://${this.bucket}.${this.host}`;
  }

  async url(key: string): Promise<string> {
    assertSafeKey(key);
    if (this.cfg.publicBaseUrl) return publicObjectUrl(this.cfg.publicBaseUrl, key);
    const seconds = this.cfg.urlExpiresSeconds;
    return seconds
      ? this.client.presignedGetObject(this.bucket, key, seconds)
      : this.client.presignedGetObject(this.bucket, key);
  }

  async put(key: string, data: Buffer, contentType: string): Promise<StorageObject> {
    assertSafeKey(key);
    await this.client.putObject(this.bucket, key, data, data.byteLength, {
      'Content-Type': contentType,
    });
    return { key, sizeBytes: data.byteLength, contentType };
  }

  async get(key: string): Promise<Buffer> {
    assertSafeKey(key);
    const stream = await this.client.getObject(this.bucket, key);
    const chunks: Buffer[] = [];
    for await (const c of stream) chunks.push(c as Buffer);
    return Buffer.concat(chunks);
  }

  async delete(key: string): Promise<void> {
    assertSafeKey(key);
    await this.client.removeObject(this.bucket, key).catch(() => undefined);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.statObject(this.bucket, key);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 只读探测用 `listObjectsV2` 而不是 `bucketExists`。
   *
   * `bucketExists` 走 HEAD /，对**无权 ListBucket 但能读写对象**的桶会 403，
   * 云上按前缀授权的子账号很常见 —— 那种情况下后端其实可用，报「桶不存在」
   * 会把运营推向错误的排查方向。列 1 个对象同时证明凭据有效、Region 正确、桶可达。
   */
  async probe(opts?: { verifyWrite?: boolean }) {
    const t0 = Date.now();
    try {
      await this.client.listObjectsV2(this.bucket, '', true);
      const base = `连通正常 · ${this.vendorLabel()} · ${this.base()}`;
      if (!opts?.verifyWrite) {
        return { ok: true, message: `${base}（只读探测）`, latencyMs: Date.now() - t0 };
      }
      const detail = await verifyWriteProbe({
        put: (k, d, ct) => this.put(k, d, ct),
        get: (k) => this.get(k),
        remove: (k) => this.client.removeObject(this.bucket, k),
      });
      return {
        ok: true,
        message: `${base} · ${detail}${this.cfg.publicBaseUrl ? ` · 公开域名 ${this.cfg.publicBaseUrl}` : ''}`,
        latencyMs: Date.now() - t0,
      };
    } catch (e) {
      return {
        ok: false,
        message:
          `连通失败: ${probeFailureMessage(e)}` +
          `（厂商=${this.vendorLabel()} Endpoint=${this.host} Region=${this.resolvedRegion} Bucket=${this.bucket}）`,
      };
    }
  }

  credentialStatus() {
    return {
      configured: true,
      masked: maskSecret(this.cfg.accessKey),
      endpoint: this.base(),
    };
  }
}
