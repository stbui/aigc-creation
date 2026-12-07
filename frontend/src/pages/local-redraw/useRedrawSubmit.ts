/**
 * 局部重绘的写操作：遮罩导出 / 上传、标注参数拼装与任务提交。
 *
 * 只有这一处做遮罩上传与 `run`，页面其他部分都只读状态。依赖由组合器注入，
 * 本模块不读全局上下文，便于单独测试与复用。
 */
import { useState } from 'react';

import { assetsApi } from './api';
import type { ToolAsset } from './components';
import type { AnnotationDraft, MaskPainterHandle, RegionBounds } from './constants';
import type { MaskCache } from './useMaskCache';

interface SubmitNotice {
  warning: (text: string) => void;
  error: (text: string) => void;
}

interface RedrawSubmitOptions {
  images: ToolAsset[];
  sourceImage: ToolAsset | undefined;
  uploading: boolean;
  painted: boolean;
  regions: RegionBounds[];
  drafts: Record<number, AnnotationDraft>;
  painter: { current: MaskPainterHandle | null };
  maskCache: MaskCache;
  brush: number;
  ratio: string;
  resolution: string;
  blocked: boolean;
  submitting: boolean;
  uploadBusy: boolean;
  run: (images: ToolAsset[], params: Record<string, unknown>) => Promise<void>;
  notice: SubmitNotice;
  ensureProject: () => Promise<string>;
}

export function useRedrawSubmit({
  images,
  sourceImage,
  uploading,
  painted,
  regions,
  drafts,
  painter,
  maskCache,
  brush,
  ratio,
  resolution,
  blocked,
  submitting,
  uploadBusy,
  run,
  notice,
  ensureProject,
}: RedrawSubmitOptions) {
  /** 遮罩上传期间也要禁用按钮 —— 否则连点会传两份遮罩 */
  const [preparing, setPreparing] = useState(false);

  // 上传参考图或遮罩时只禁用提交，保留画布与笔迹。
  const canSubmit =
    Boolean(sourceImage) &&
    painted &&
    regions.length > 0 &&
    regions.every((region) => Boolean(drafts[region.id]?.prompt.trim())) &&
    !uploading &&
    !uploadBusy &&
    !preparing &&
    !blocked;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    const submitRegions = painter.current?.getRegionBounds() ?? regions;
    if (submitRegions.length === 0) {
      notice.warning('请先在图片上标注需要重绘的区域');
      return;
    }
    const missingDescription = submitRegions.some(
      (region) => !drafts[region.id]?.prompt.trim(),
    );
    if (missingDescription) {
      notice.warning('请为每个标注区域填写重绘描述');
      return;
    }
    const annotations = submitRegions.map((region, index) => ({
      annotationId: String(region.id),
      label: `标注${index + 1}`,
      instruction: drafts[region.id]!.prompt.trim(),
      referenceAssetId: drafts[region.id]?.reference?.id ?? null,
      bounds: {
        x: region.x,
        y: region.y,
        width: region.width,
        height: region.height,
        sourceWidth: region.sourceWidth,
        sourceHeight: region.sourceHeight,
      },
    }));
    const parts = annotations.map((item) => `${item.label}：${item.instruction}`);

    const sourceId = sourceImage?.id ?? null;
    if (maskCache.sourceIdRef.current !== sourceId) {
      maskCache.blobRef.current = null;
      maskCache.assetIdRef.current = null;
      maskCache.sourceIdRef.current = sourceId;
    }
    let maskAssetId: string | undefined;
    try {
      setPreparing(true);
      const freshBlob = await painter.current?.toBlob();
      const blob = freshBlob ?? maskCache.blobRef.current;
      if (!blob) {
        notice.warning('请先在图片上标注需要重绘的区域');
        return;
      }
      if (freshBlob) {
        maskCache.blobRef.current = freshBlob;
        maskCache.assetIdRef.current = null;
      }
      if (!maskCache.assetIdRef.current) {
        const projectId = await ensureProject();
        const file = new File([blob], `mask-${Date.now()}.png`, { type: 'image/png' });
        const asset = await assetsApi.upload(file, projectId);
        maskCache.assetIdRef.current = asset.id;
      }
      maskAssetId = maskCache.assetIdRef.current ?? undefined;
    } catch (error) {
      notice.error((error as Error).message || '遮罩上传失败，请重试');
      return;
    } finally {
      setPreparing(false);
    }

    await run(images, {
      prompt: parts.join('；'),
      annotations: JSON.stringify(annotations),
      modelGuideAssetId: maskAssetId,
      strength: Math.min(1, Math.max(0, brush / 60)),
      ratio,
      size: resolution,
      ...(ratio !== 'original' ? { imageRatio: ratio } : {}),
      ...(maskAssetId ? { maskAssetId } : {}),
      outputCount: 1,
    });
  };

  return { preparing, canSubmit, submit };
}
