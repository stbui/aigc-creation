/**
 * 遮罩素材缓存。
 *
 * 提交后结果态会卸载标注画布，painter 也随之清空。「重新生成」必须复用
 * 上一次的遮罩快照，否则会误报「请先标注」；同一张源图且遮罩未改时也复用
 * 已上传的素材，避免每次重试都新传一份 PNG。
 */
import { useCallback, useRef } from 'react';

export function useMaskCache() {
  const blobRef = useRef<Blob | null>(null);
  const assetIdRef = useRef<string | null>(null);
  const sourceIdRef = useRef<string | null>(null);
  /** 上一次同步到画布的上传位 id；用于识别「换了源图」。 */
  const lastSourceIdRef = useRef<string | null>(null);

  const reset = useCallback(() => {
    blobRef.current = null;
    assetIdRef.current = null;
    sourceIdRef.current = null;
  }, []);

  return { blobRef, assetIdRef, sourceIdRef, lastSourceIdRef, reset };
}

export type MaskCache = ReturnType<typeof useMaskCache>;
