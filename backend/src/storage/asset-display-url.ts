import type { StorageBackend } from './storage.contract';

/**
 * 素材展示地址。云端对象存储的 `sourceUrl` 是**写入时**生成的预签名链接，
 * 有效期到了 OSS 会直接 403（`Request has expired`）；`storageKey` 才是唯一真相。
 * 读接口下发前按 key 重新签名，前端拿到的才是此刻可用的地址。
 *
 * 本地存储返回 null：`/uploads/*` 的鉴权由 `SignedUrlService` 的 HMAC 负责，
 * 这里不重复签名。
 */

/** 素材在存储层的最小投影：展示地址解析只认这几个字段。 */
export interface AssetStorageRef {
  sourceUrl: string;
  storageBackend?: string | null;
  storageKey?: string | null;
}

/** 云端素材（按 key 重新签名）；本地 / 无 key 的历史记录不适用 */
export function isCloudAsset(
  asset: AssetStorageRef,
): asset is AssetStorageRef & { storageBackend: StorageBackend; storageKey: string } {
  return !!asset.storageKey && !!asset.storageBackend && asset.storageBackend !== 'local';
}
