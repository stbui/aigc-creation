/**
 * 媒体 adapter —— **唯一**把后端 DTO 归一化成 `MediaRef` 的地方。
 *
 * 归一的全部决策：
 *   1. 地址：`signedUrl || sourceUrl`，再经 `toAbsoluteUrl` 补基址。签名开启时
 *      直接用 `sourceUrl` 会 403，所以顺序不能反（`lib/api.ts` 的 `assetSrc`）。
 *   2. 模态：产出自带 `modality` 就用它；素材投影没有该字段时按 `format`
 *      mime 前缀推导（`modalityOfFormat`）。
 *   3. 缺地址：**返回 `null` 而不是空串** —— 调用方必须显式处理「成功但素材
 *      缺失」，否则会渲染出一张破图（`hooks/useResultGallery.ts` 对
 *      `assetSrc` 为空的分支的处理即为此）。
 *
 * 依赖方向：adapter 可以 import `lib/api`（传输层），domain 不能 import 本文件。
 */

import { assetSrc } from '../lib/api';
import type { MediaAssetLike, MediaModality, MediaRef } from '../domain/media/types';
import { modalityOfFormat } from '../domain/media/media';

/** 素材 DTO → 领域媒体；地址缺失时返回 null。 */
export function toMediaRef(asset?: MediaAssetLike | null): MediaRef | null {
  if (!asset) return null;
  const url = assetSrc(asset);
  if (!url) return null;
  const modality: MediaModality | undefined =
    asset.modality === 'video' || asset.modality === 'image'
      ? asset.modality
      : asset.format
        ? modalityOfFormat(asset.format)
        : undefined;
  return {
    ...(asset.id ? { assetId: asset.id } : {}),
    url,
    ...(asset.format ? { format: asset.format } : {}),
    ...(modality ? { modality } : {}),
    // width / height 为 0 视为「后端没给」，不落字段（0 会让布局算成零尺寸）
    ...(asset.width ? { width: asset.width } : {}),
    ...(asset.height ? { height: asset.height } : {}),
    ...(asset.durationMs !== undefined ? { durationMs: asset.durationMs } : {}),
  };
}

/**
 * 任务的多产出列表 → 领域媒体列表。
 *
 * 输入顺序即展示顺序：`outputAssets` 有值用整体，否则回落单条 `outputAsset`。
 * 旧后端缺 `outputAssets` 时行为与改造前一致。
 */
export function toMediaRefs(
  outputAssets?: readonly MediaAssetLike[] | null,
  outputAsset?: MediaAssetLike | null,
): MediaRef[] {
  const list =
    outputAssets && outputAssets.length > 0 ? outputAssets : outputAsset ? [outputAsset] : [];
  return list.map((item) => toMediaRef(item)).filter((item): item is MediaRef => item !== null);
}

/** 主产出（首项）；无可用产出时 undefined。 */
export function primaryMedia(refs: readonly MediaRef[]): MediaRef | undefined {
  return refs[0];
}
