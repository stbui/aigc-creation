import { useMemo, useState } from 'react';

import type { ToolResult } from './components';

/** 归一化任务结果，并提供图片灯箱的导航状态。 */
export function useWatermarkResult(result: ToolResult | null) {
  const [url, setUrl] = useState<string | null>(null);
  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );
  const items = useMemo(
    () =>
      results
        .filter((item) => item.status === 'succeeded' && item.url && item.modality !== 'video')
        .map((item) => ({
          id: item.url!,
          // 产出自带素材 id：签名过期时查看器凭它换一次新地址
          assetId: item.assetId ?? item.url!,
          url: item.url!,
          width: item.width,
          height: item.height,
        })),
    [results],
  );
  const index = url ? items.findIndex((item) => item.url === url) : -1;

  return { results, items, index, url, setUrl };
}
