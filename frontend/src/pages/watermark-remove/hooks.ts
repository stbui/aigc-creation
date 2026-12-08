/**
 * 去除水印页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 各 hook 只维护一个职责，`useWatermarkRemove` 只负责把它们连接成页面状态。
 *
 * 约定: `watermark-remove/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

import { useCallback, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditCost, useCreditLabel } from '../../hooks/useCreditLabel';
import { useProject } from '../../hooks/useProject';
import { useToolHistory } from '../../hooks/useToolHistory';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import { assetsApi } from './api';
import { type ToolAsset, type UploadSpec } from './components';
import { useMaskEditor } from './useMaskEditor';
import { useWatermarkPricing } from './useWatermarkPricing';
import { useWatermarkResult } from './useWatermarkResult';

const CAPABILITY = 'remove_watermark';

type ToolTaskRun = ReturnType<typeof useToolTask>['run'];

/**
 * 遮罩产物缓存、遮罩上传与任务投递。
 *
 * 这里不持有任务轮询结果，也不管理编辑器工具状态。
 */
function useMaskSubmission({
  painter,
  run,
}: {
  painter: ReturnType<typeof useMaskEditor>['painter'];
  run: ToolTaskRun;
}) {
  const { message } = useApp();
  const { ensureProject } = useProject();
  const maskBlobRef = useRef<Blob | null>(null);
  const maskAssetIdRef = useRef<string | null>(null);
  const maskSourceIdRef = useRef<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const reset = useCallback(() => {
    maskBlobRef.current = null;
    maskAssetIdRef.current = null;
    maskSourceIdRef.current = null;
    setPreparing(false);
  }, []);

  const submit = useCallback(
    async (inputs: ToolAsset[]) => {
      let maskAssetId: string | undefined;
      try {
        setPreparing(true);
        const sourceId = inputs[0]?.id ?? null;
        if (maskSourceIdRef.current !== sourceId) {
          maskBlobRef.current = null;
          maskAssetIdRef.current = null;
          maskSourceIdRef.current = sourceId;
        }
        const freshBlob = await painter.current?.toBlob();
        const blob = freshBlob ?? maskBlobRef.current;
        if (!blob) {
          message.warning('请先在图片上框出水印区域');
          return;
        }
        if (freshBlob) {
          maskBlobRef.current = freshBlob;
          maskAssetIdRef.current = null;
        }
        if (!maskAssetIdRef.current) {
          const projectId = await ensureProject();
          const asset = await assetsApi.upload(
            new File([blob], `watermark-mask-${Date.now()}.png`, { type: 'image/png' }),
            projectId,
          );
          maskAssetIdRef.current = asset.id;
        }
        maskAssetId = maskAssetIdRef.current;
      } catch (error) {
        message.error((error as Error).message || '遮罩上传失败，请重试');
        return;
      } finally {
        setPreparing(false);
      }

      /*
       * 不提交 mode：能力定义只声明 auto / region，误传 manual 会被
       * validateCapabilityParams 在扣费前判 40001。专用页的「手动标注」语义
       * 已由 detectionMode=MANUAL + maskAssetId 表达，不需要第三个枚举值。
       */
      await run(inputs, {
        detectionMode: 'MANUAL',
        ...(maskAssetId ? { maskAssetId } : {}),
        outputFormat: 'PNG',
      });
    },
    [ensureProject, message, painter, run],
  );

  return { preparing, reset, submit };
}

/** 能力可用状态与登录后的提交拦截。 */
function useWatermarkAvailability() {
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason } = useCapabilityRuntime(CAPABILITY);
  return {
    blocked: Boolean(token) && capabilityBlocked,
    unavailableReason: reason,
  };
}

/** 去除水印页面的状态组合：只负责连接各单一职责 hook。 */
export function useWatermarkRemove(upload: UploadSpec) {
  const { message } = useApp();
  const mask = useMaskEditor();
  const availability = useWatermarkAvailability();
  const autoCreditLabel = useCreditLabel(CAPABILITY);
  const creditCost = useCreditCost(CAPABILITY);
  /*
   * 报价由 `useWatermarkPricing` 在页面层持有：`ModelPicker` 挂在高级设置
   * 浮层里，浮层不展开时它根本不渲染，靠它的回调驱动 `canSubmit` 会让主按钮
   * 在默认路径上永久禁用。选择器展开时经 `quoteState` 复用同一份报价。
   */
  const pricing = useWatermarkPricing({
    capability: CAPABILITY,
    requiredInputs: ['mask'],
    autoCreditLabel,
    creditCost,
  });
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '处理结果已生成',
  });
  const {
    preparing: maskPreparing,
    reset: resetMaskSubmission,
    submit: submitMask,
  } = useMaskSubmission({ painter: mask.painter, run });

  const [sourceImage, setSourceImage] = useState<ToolAsset | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const lastSourceIdRef = useRef<string | null>(null);
  const resetMask = mask.reset;
  const clearMask = mask.clear;

  const handleImagesChange = useCallback(
    (nextImages: ToolAsset[]) => {
      const next = nextImages[0] ?? null;
      setSourceImage(next);
      if (lastSourceIdRef.current === (next?.id ?? null)) return;
      lastSourceIdRef.current = next?.id ?? null;
      resetMask();
      resetMaskSubmission();
      setSourceUrl('');
      setResult(null);
      invalidate();
    },
    [invalidate, resetMask, resetMaskSubmission, setResult],
  );

  const handleHistoryReuse = useCallback(() => {
    clearMask();
    resetMaskSubmission();
    setSourceUrl('');
    setResult(null);
  }, [clearMask, resetMaskSubmission, setResult]);

  const uploadSlots = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });
  const lightbox = useWatermarkResult(result);
  const history = useToolHistory(CAPABILITY, result?.url);

  const canSubmit =
    mask.painted &&
    !maskPreparing &&
    uploadSlots.images.length > 0 &&
    !uploadSlots.uploading &&
    pricing.quoteReady &&
    !availability.blocked;

  const submitCurrent = useCallback(async () => {
    if (!canSubmit || submitting) return;
    if (availability.blocked) {
      message.warning(availability.unavailableReason || '该创作工具当前不可提交');
      return;
    }
    setSourceUrl(uploadSlots.images[0]?.url ?? '');
    await submitMask(uploadSlots.images);
  }, [
    availability.blocked,
    availability.unavailableReason,
    canSubmit,
    submitMask,
    message,
    submitting,
    uploadSlots.images,
  ]);

  const startReannotation = useCallback(() => {
    clearMask();
    resetMaskSubmission();
    setResult(null);
  }, [clearMask, resetMaskSubmission, setResult]);

  return {
    mask: {
      painter: mask.painter,
      tool: mask.tool,
      setTool: mask.setTool,
      zoom: mask.zoom,
      pan: mask.pan,
      setPan: mask.setPan,
      painted: mask.painted,
      canUndo: mask.canUndo,
      canRedo: mask.canRedo,
      regions: mask.regions,
      onState: mask.onState,
      onRemoveRegion: mask.onRemoveRegion,
      onZoomIn: mask.onZoomIn,
      onZoomOut: mask.onZoomOut,
    },
    upload: {
      ...uploadSlots,
      sourceImage,
    },
    pricing: {
      ratio: pricing.ratio,
      setRatio: pricing.setRatio,
      resolution: pricing.resolution,
      setResolution: pricing.setResolution,
      /** 报价参数：`ModelPicker` 与报价指纹判据必须同一份对象序列化 */
      quoteOptions: pricing.quoteOptions,
      /** 页面层报价状态，选择器展开时复用（浮层关闭时报价仍然有效） */
      quoteState: pricing.quoteState,
      quoteReady: pricing.quoteReady,
      settingsOpen: pricing.settingsOpen,
      toggleSettings: pricing.toggleSettings,
      creditLabel: pricing.creditLabel,
    },
    task: {
      blocked: availability.blocked,
      unavailableReason: availability.unavailableReason,
      submitting,
      result,
      results: lightbox.results,
      sourceUrl,
      canSubmit,
      submitCurrent,
      startReannotation,
    },
    history,
    lightbox: {
      items: lightbox.items,
      index: lightbox.index,
      url: lightbox.url,
      setUrl: lightbox.setUrl,
    },
  };
}

export type WatermarkRemoveController = ReturnType<typeof useWatermarkRemove>;
