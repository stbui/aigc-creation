import type { CloudProviderConfig } from './cloud-storage.config';
import { thumbnailParam } from './image-process';
import type { StorageObject, StorageProvider } from './storage.contract';
import { probeFailureMessage, verifyWriteProbe } from './storage.probe';
import { assertSafeKey, maskSecret } from './storage.utils';

/** 七牛下载凭证的默认有效期：7 天。 */
const DEFAULT_URL_EXPIRES_SECONDS = 7 * 24 * 3600;
/** 七牛「文件不存在」的状态码。 */
const NO_SUCH_FILE = 612;

interface QiniuResponse<T = unknown> {
  data?: T;
  resp?: { statusCode?: number };
}

/** 注入点：SDK 命名空间与下载用的 fetch（单测用假实现）。 */
export interface QiniuDeps {
  qiniu?: any;
  fetch?: typeof fetch;
}

/**
 * 七牛云 Kodo provider —— 官方 `qiniu` SDK。
 *
 * 七牛的下载链接只能基于空间绑定的域名：私有空间由 `privateDownloadUrl`
 * 生成带 `e`/`token` 的链接，图片处理表达式作为查询串的一部分一起参与签名。
 */
export class QiniuKodoProvider implements StorageProvider {
  readonly backend = 's3' as const;
  private readonly qiniu: any;
  private readonly mac: any;
  private readonly bucketManager: any;
  private readonly uploader: any;
  private readonly putExtraCtor: any;
  private readonly fetcher: typeof fetch;

  constructor(
    private readonly cfg: CloudProviderConfig,
    deps: QiniuDeps = {},
  ) {
    const qiniu = deps.qiniu ?? require('qiniu');
    if (!cfg.publicBaseUrl) throw new Error('七牛云 Kodo 必须配置空间绑定的访问域名');
    this.qiniu = qiniu;
    this.fetcher = deps.fetch ?? fetch;
    this.mac = new qiniu.auth.digest.Mac(cfg.accessKey, cfg.secretKey);
    const config = new qiniu.conf.Config({ useHttpsDomain: true });
    this.bucketManager = new qiniu.rs.BucketManager(this.mac, config);
    this.uploader = new qiniu.form_up.FormUploader(config);
    this.putExtraCtor = qiniu.form_up.PutExtra;
  }

  private domain(): string {
    return this.cfg.publicBaseUrl!.replace(/\/+$/, '');
  }

  private deadline(): number {
    const seconds = this.cfg.urlExpiresSeconds ?? DEFAULT_URL_EXPIRES_SECONDS;
    return Math.floor(Date.now() / 1000) + seconds;
  }

  async url(key: string): Promise<string> {
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') {
      return this.bucketManager.publicDownloadUrl(this.domain(), key);
    }
    return this.bucketManager.privateDownloadUrl(this.domain(), key, this.deadline());
  }

  /**
   * 预览缩略图地址：处理表达式随文件名一起进入待签 URL。
   *
   * 私有空间若签名之后再拼查询串，token 与 URL 不匹配，链接直接 401。
   */
  async thumbUrl(key: string, width: number): Promise<string | null> {
    const process = thumbnailParam('qiniu', width);
    if (!process) return null;
    assertSafeKey(key);
    if (this.cfg.accessMode === 'public') {
      return `${this.bucketManager.publicDownloadUrl(this.domain(), key)}?${process}`;
    }
    return this.bucketManager.privateDownloadUrl(
      this.domain(),
      `${key}?${process}`,
      this.deadline(),
    );
  }

  async put(key: string, data: Buffer, contentType: string): Promise<StorageObject> {
    assertSafeKey(key);
    const policy = new this.qiniu.rs.PutPolicy({ scope: `${this.cfg.bucket}:${key}` });
    const token = policy.uploadToken(this.mac);
    const extra = new this.putExtraCtor(undefined, {}, contentType);
    const result = await this.uploader.put(token, key, data, extra);
    const status = result?.resp?.statusCode;
    if (status !== 200) throw formatError('上传', result);
    return { key, sizeBytes: data.byteLength, contentType };
  }

  /** 下载走空间域名：私有空间先把链接签出来，再按普通 HTTP 取回。 */
  async get(key: string): Promise<Buffer> {
    const response = await this.fetcher(await this.url(key));
    if (!response.ok) throw new Error(`七牛下载失败: HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    await this.deleteStrict(key).catch(() => undefined);
  }

  async deleteStrict(key: string): Promise<void> {
    assertSafeKey(key);
    const result: QiniuResponse = await this.bucketManager.delete(this.cfg.bucket, key);
    const status = result?.resp?.statusCode;
    if (status === 200 || status === NO_SUCH_FILE) return;
    throw formatError('删除', result);
  }

  async exists(key: string): Promise<boolean> {
    assertSafeKey(key);
    const result: QiniuResponse = await this.bucketManager.stat(this.cfg.bucket, key);
    const status = result?.resp?.statusCode;
    if (status === 200) return true;
    if (status === NO_SUCH_FILE) return false;
    throw formatError('查询', result);
  }

  /** 只读探测列 1 个文件：证明凭据、空间与域名配置都可用。 */
  async probe(opts?: { verifyWrite?: boolean }) {
    const t0 = Date.now();
    try {
      const list: QiniuResponse = await this.bucketManager.listPrefix(this.cfg.bucket, { limit: 1 });
      if (list?.resp?.statusCode !== 200) throw formatError('列举', list);
      const base = `连通正常 · 七牛云 Kodo · ${this.domain()}`;
      if (!opts?.verifyWrite) {
        return { ok: true, message: `${base}（只读探测）`, latencyMs: Date.now() - t0 };
      }
      const detail = await verifyWriteProbe({
        put: (k, d, ct) => this.put(k, d, ct),
        get: (k) => this.get(k),
        remove: (k) => this.bucketManager.delete(this.cfg.bucket, k),
      });
      return { ok: true, message: `${base} · ${detail}`, latencyMs: Date.now() - t0 };
    } catch (error) {
      return {
        ok: false,
        message: `连通失败: ${probeFailureMessage(error)}（${this.domain()}）`,
      };
    }
  }

  credentialStatus() {
    return {
      configured: true,
      masked: maskSecret(this.cfg.accessKey),
      endpoint: this.domain(),
    };
  }
}

/** 七牛 SDK 不抛 HTTP 错误，状态码要自己翻译成异常。 */
function formatError(action: string, result: QiniuResponse): Error {
  const status = result?.resp?.statusCode ?? '未知';
  const detail = (result?.data as { error?: string } | undefined)?.error;
  return new Error(`七牛${action}失败: HTTP ${status}${detail ? ` · ${detail}` : ''}`);
}
