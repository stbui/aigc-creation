import type { StorageObject, StorageProvider } from './storage.contract';
import { probeFailureMessage, verifyWriteProbe } from './storage.probe';
import { assertSafeKey, maskSecret, publicObjectUrl } from './storage.utils';
import { findS3Vendor, resolveS3Endpoint } from './s3-vendors';
import { imageProcessParam } from './image-process';

/** SDK 的预签名默认有效期：7 天。 */
const DEFAULT_URL_EXPIRES_SECONDS = 7 * 24 * 3600;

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
   * 部分 S3 兼容服务需要 path-style，因此必须可配而不是写死。
   */
  pathStyle?: boolean;
}

/**
 * S3 兼容后端 —— 市面主流对象存储的统一入口。
 *
 * 使用 HTTPS、带 Region 的 SigV4 和可配置寻址方式。配置 S3 时按需加载 `minio` SDK。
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
      // SDK 默认 pathStyle=true；公有云通常必须使用 virtual-host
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

  /**
   * 预览缩略图地址：把厂商的图片处理参数并入预签名查询串。
   *
   * 参数必须在签名前加入，签名后追加会破坏 SigV4。厂商不支持时返回 null。
   */
  async thumbUrl(key: string, width: number): Promise<string | null> {
    const process = imageProcessParam(this.cfg.vendor, width);
    if (!process) return null;
    assertSafeKey(key);
    if (this.cfg.publicBaseUrl) {
      return `${publicObjectUrl(this.cfg.publicBaseUrl, key)}?x-oss-process=${encodeURIComponent(process)}`;
    }
    return this.client.presignedGetObject(
      this.bucket,
      key,
      this.cfg.urlExpiresSeconds ?? DEFAULT_URL_EXPIRES_SECONDS,
      { 'x-oss-process': process },
    );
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
    await this.deleteStrict(key).catch(() => undefined);
  }

  /**
   * 严格删除：对象本来就不存在视为成功，网络 / 鉴权 / 限流等真实失败抛出。
   *
   * 只有「不存在」可以吞：重试队列的成功判据必须区分「已经删掉」和
   * 「这次没删掉」，否则永久的 4xx 会被反复重试到天荒地老。
   */
  async deleteStrict(key: string): Promise<void> {
    assertSafeKey(key);
    try {
      await this.client.removeObject(this.bucket, key);
    } catch (error) {
      const code = String((error as { code?: string }).code ?? '');
      if (code === 'NoSuchKey' || code === 'NotFound' || code === '404') return;
      throw error;
    }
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
