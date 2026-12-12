import type { StorageBackend } from './storage.contract';

/**
 * 素材展示地址。云端（S3 / MinIO）的 `sourceUrl` 是**写入时**生成的预签名链接，
 * 有效期到了 OSS 会直接 403（`Request has expired`）；`storageKey` 才是唯一真相。
 * 读接口下发前按 key 重新签名，前端拿到的才是此刻可用的地址。
 *
 * 本地存储返回 null：`/uploads/*` 的鉴权由 `SignedUrlService` 的 HMAC 负责，
 * 这里不重复签名。
 */
export type AssetDisplayUrlResolver = (asset: {
  sourceUrl: string;
  storageBackend?: string | null;
  storageKey?: string | null;
}) => Promise<string | null>;

/** 云端素材（按 key 重新签名）；本地 / 无 key 的历史记录不适用 */
export function isCloudAsset(asset: {
  storageBackend?: string | null;
  storageKey?: string | null;
}): asset is { storageBackend: StorageBackend; storageKey: string } {
  return !!asset.storageKey && !!asset.storageBackend && asset.storageBackend !== 'local';
}

