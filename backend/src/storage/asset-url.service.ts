import { Injectable } from '@nestjs/common';
import { SignedUrlOptions, SignedUrlService } from '../common/signed-url.service';
import { StorageService } from './storage.service';

/** 解析展示地址所需的最小素材投影。 */
export interface AssetUrlSource {
  sourceUrl: string;
  /** MIME；视频对象不能走图片处理参数 */
  format?: string | null;
  storageBackend?: string | null;
  storageKey?: string | null;
}

/**
 * 素材展示地址的唯一出口。
 *
 * 云端素材的 `sourceUrl` 是**写入时**生成的预签名链接，有效期过后 OSS 返回
 * 403（`Request has expired`）；本地 `/uploads/*` 在开启签名后需要 HMAC。
 * 两条规则只在这里实现一次，业务侧不直接拼 `signedUrl.displayUrl()`，
 * 否则新读路径会再次把过期链接原样交给浏览器。
 */
@Injectable()
export class AssetUrlService {
  constructor(
    private readonly storage: StorageService,
    private readonly signedUrl: SignedUrlService,
  ) {}

  /**
   * 原图地址：云端按 `storageKey` 重签；本地按签名配置追加 HMAC，
   * 签名未开启时原样返回。
   */
  async url(asset: AssetUrlSource, options: SignedUrlOptions = {}): Promise<string> {
    const resolved = await this.resolve(asset);
    return this.signedUrl.displayUrl(resolved, options) ?? resolved;
  }

  /**
   * 未加本地签名的地址：云端重签，本地原样返回。
   *
   * 供同时下发 `sourceUrl` 与 `signedUrl` 两个字段的接口使用 ——
   * `sourceUrl` 保持不带签名，前端优先取 `signedUrl`。
   */
  async resolve(asset: AssetUrlSource): Promise<string> {
    return (await this.storage.readUrl(asset)) ?? asset.sourceUrl;
  }

  /**
   * 云端缩略图地址；后端不支持图片处理时返回 null。
   *
   * 本地 `/uploads/*` 的缩略图由 `?w=` 中间件生成，前端自行追加参数，
   * 因此这里不为本地拼地址。视频对象带上图片处理参数会被 OSS 判为非法图片，
   * 这类素材返回 null，调用方回落到原地址。
   */
  async thumb(
    asset: AssetUrlSource,
    width: number,
    options: SignedUrlOptions = {},
  ): Promise<string | null> {
    if (asset.format?.startsWith('video/')) return null;
    const thumb = await this.storage.thumbUrl(asset, width);
    if (!thumb) return null;
    return this.signedUrl.displayUrl(thumb, options) ?? thumb;
  }

  /** 单字符串预览地址：优先云端缩略图，取不到时退回原图。 */
  async preview(
    asset: AssetUrlSource,
    width = 640,
    options: SignedUrlOptions = {},
  ): Promise<string> {
    return (await this.thumb(asset, width, options)) ?? (await this.url(asset, options));
  }
}
