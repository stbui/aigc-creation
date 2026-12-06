/**
 * 结果派生纯函数 —— 结果比较视图、可展示判定。
 *
 * 为什么单独成文件：`result?.status === 'succeeded' && result.url && sourceUrl`
 * 这段条件在多个修图页里各写一遍（background-remove / image-translate /
 * watermark-remove / rotate-angle / product-retouch 及各商品图工作台），
 * 漏掉任意一个子条件都会把「上一张原图」和「这一张结果」拼在一起，表现为
 * 对比滑块两边不是同一张图。
 *
 * 输入用**结构类型**（`{ status, url }`）而不是壳的 `ToolResult`：`ToolResult`
 * 与 `GenerationResult` 字段同构，本函数对两者都成立，页面不需要额外映射。
 *
 * 依赖方向：纯函数，不 import React，也不 import `components/**`。
 */

import type { MediaCompare } from '../media/types';
import type { GenerationResult } from './types';

/** 结果的可判定子集（`ToolResult` / `GenerationResult` 都满足）。 */
export interface ResultLike {
  status?: string;
  url?: string | null;
}

/**
 * 领域结果 → 壳契约形状。
 *
 * `poll.ts` 已把 `cancelled` 映射成 `failed`（用户看到的是失败卡，不是超时），
 * 这里保持同一口径：只有 `succeeded` 保留，其余全部按失败。
 */
export function resultLikeOf(result: GenerationResult | null | undefined): ResultLike | null {
  if (!result) return null;
  return {
    status: result.state === 'succeeded' ? 'succeeded' : 'failed',
    url: result.media?.url,
  };
}

/** 结果是否可展示（成功且有可用地址）。 */
export function isRenderable(result: ResultLike | null | undefined): boolean {
  return Boolean(result && result.status === 'succeeded' && result.url);
}

/**
 * 原图 / 结果对比视图。
 *
 * 三个条件同时成立才给对比：结果可展示、记录过本次提交的原图、结果地址非空。
 * 否则返回 `undefined` —— 结果卡回落普通预览，而不是拿旧原图做对比。
 */
export function resultCompareOf(
  result: ResultLike | null | undefined,
  sourceUrl: string | null | undefined,
  labels: { beforeLabel?: string; afterLabel?: string } = {},
): MediaCompare | undefined {
  if (!isRenderable(result) || !sourceUrl) return undefined;
  return {
    beforeUrl: sourceUrl,
    ...(labels.beforeLabel ? { beforeLabel: labels.beforeLabel } : {}),
    ...(labels.afterLabel ? { afterLabel: labels.afterLabel } : {}),
  };
}
