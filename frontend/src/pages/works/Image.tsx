import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';

import { assetsApi, assetSrc } from './api';
import {
  WK_IMAGE,
  WK_IMAGE_BUTTON,
  WK_IMAGE_BUTTON_FAILED,
  WK_IMAGE_BUTTON_LOADED,
  WK_IMAGE_FAILED,
  WK_IMAGE_LOADED,
} from './classes';

/**
 * 作品卡里的图片。
 *
 * - 加载中保留 shimmer 底、加载完成淡入，撤掉占位时不闪白；
 * - 加载失败先按 `assetId` 重新取一次签名地址（页面停留超过签名有效期时
 *   渲染期抓到的地址已 403），刷新不到才落到可点击重试的失败态；
 * - 云端素材的 `signedUrl` / `sourceUrl` 都是写入时的预签名链接，重取也还是
 *   同一条过期地址；云端卡片改走 `/assets/:id/url` 按 `storageKey` 重签；
 * - 状态按 **URL** 记而不是布尔值 —— 刷新列表会换签名地址，布尔值不会自己复位。
 *
 * 画布按产出自然宽高比展示（`ratio`，与素材库的流水网格一致）；
 * 缺尺寸的旧产出回落到 CSS 的方形兜底。图片 `contain` 填满，不裁切内容。
 */
export function WorkImage({
  src,
  assetId,
  /** 云端存储（s3 等）的地址是预签名链接，必须走重签接口；本地 /uploads 走素材详情 */
  cloud,
  alt,
  ratio,
  priority,
  onOpen,
}: {
  src: string;
  /** 产出素材 id：签名失效时据此换一次新地址 */
  assetId?: string;
  cloud?: boolean;
  alt: string;
  /** CSS aspect-ratio 值（如 `1024 / 1536`）；不传用方形兜底 */
  ratio?: string;
  /** 首屏前两张: 不懒加载, 让作品页一进来就有图可看 */
  priority?: boolean;
  onOpen: () => void;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [refreshedSrc, setRefreshedSrc] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  /** 每张图只自动刷新一次签名，避免 403 时反复打接口 */
  const refreshAttempted = useRef(false);
  const displaySrc = refreshedSrc ?? src;
  const loaded = loadedSrc === displaySrc;
  const failed = failedSrc === displaySrc;

  // 换一张图（列表刷新 / 翻页）时清空上一张的刷新与失败状态
  useEffect(() => {
    refreshAttempted.current = false;
    setRefreshedSrc(null);
    setLoadedSrc(null);
    setFailedSrc(null);
  }, [src]);

  // 缓存命中时 load 可能早于监听挂载, 会永远停在 shimmer 上
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) setLoadedSrc(displaySrc);
  }, [displaySrc, retryNonce]);

  const handleError = () => {
    if (assetId && !refreshAttempted.current && !failedSrc) {
      refreshAttempted.current = true;
      const refreshed = cloud
        ? assetsApi.refreshUrl(assetId).then((result) => result.url ?? undefined)
        : assetsApi.get(assetId).then((asset) => assetSrc(asset));
      void refreshed
        .then((next) => {
          // 后端未开签名（或签出的也是同一地址）时没有必要换 src
          if (!next || next === displaySrc) throw new Error('asset URL is not refreshable');
          setFailedSrc(null);
          setRefreshedSrc(next);
        })
        .catch(() => setFailedSrc(displaySrc));
      return;
    }
    setFailedSrc(displaySrc);
  };

  const retry = () => {
    setFailedSrc(null);
    setLoadedSrc(null);
    // 手动重试时允许多刷新一次签名：后端恢复或签名轮转后即可自愈
    refreshAttempted.current = false;
    setRetryNonce((n) => n + 1);
  };

  return (
    <button
      type="button"
      className={`${WK_IMAGE_BUTTON}${loaded ? ` ${WK_IMAGE_BUTTON_LOADED}` : ''}${failed ? ` ${WK_IMAGE_BUTTON_FAILED}` : ''}`}
      style={ratio ? { aspectRatio: ratio } : undefined}
      onClick={failed ? retry : onOpen}
      aria-label={failed ? '图片加载失败，点击重试' : `查看${alt}大图`}
      title={failed ? '加载失败，点击重试' : '点击查看大图'}
    >
      <img
        ref={imgRef}
        key={`${displaySrc}:${retryNonce}`}
        src={displaySrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={`${WK_IMAGE}${loaded ? ` ${WK_IMAGE_LOADED}` : ''}`}
        onLoad={() => setLoadedSrc(displaySrc)}
        onError={handleError}
      />
      {failed && (
        <span className={WK_IMAGE_FAILED}>
          <ImageOff size={18} />
          <small>加载失败，点击重试</small>
        </span>
      )}
    </button>
  );
}
