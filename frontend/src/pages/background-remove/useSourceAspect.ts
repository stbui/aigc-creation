/**
 * 原图预览的宽高比测量。
 *
 * 初始按 16:10 占位，图片加载完成后用自然尺寸修正，避免竖图在预览里被
 * 拉扁。逻辑留在 hook，`SourcePreview` 只负责把结果映射成 DOM。
 */
import { useState, type SyntheticEvent } from 'react';

export function useSourceAspect(initial = 1.6) {
  const [aspect, setAspect] = useState(initial);

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) setAspect(naturalWidth / naturalHeight);
  };

  return { aspect, handleLoad };
}
