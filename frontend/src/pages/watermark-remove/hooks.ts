/**
 * 去除水印页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 各 hook 只维护一个职责，`useWatermarkRemove` 只负责把它们连接成页面状态。
 *
 * 约定: `watermark-remove/` 下的文件不从 `src/hooks` / `src/context` 直接取 hook,
 * 一律经由本文件 —— 目录内新增通用 hook 时在这里补一行 re-export。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditCost, useCreditLabel } from '../../hooks/useCreditLabel';
import { useProject } from '../../hooks/useProject';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import { assetsApi } from './api';
import {
  type PublicModelGroup,
  type ToolAsset,
  type ToolResult,
  type UploadSpec,
  type WatermarkMaskHandle,
  type WatermarkMaskRegion,
  type WatermarkMaskTool,
} from './components';
import { ZOOM_DEFAULT, ZOOM_STEP } from './constants';
import { clampZoom } from './utils';

const CAPABILITY = 'remove_watermark';

type ToolTaskRun = ReturnType<typeof useToolTask>['run'];

/** 遮罩编辑器的可见交互状态与键盘操作。 */
function useMaskEditorState() {
  const painter = useRef<WatermarkMaskHandle | null>(null);
  const [tool, setTool] = useState<WatermarkMaskTool>('rect');
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [painted, setPainted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [regions, setRegions] = useState<WatermarkMaskRegion[]>([]);

  const reset = useCallback(() => {
    setPainted(false);
    setCanUndo(false);
    setCanRedo(false);
    setRegions([]);
    setZoom(ZOOM_DEFAULT);
    setPan({ x: 0, y: 0 });
    setTool('rect');
  }, []);

  const clear = useCallback(() => {
    painter.current?.clear();
    reset();
  }, [reset]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) painter.current?.redo();
        else painter.current?.undo();
        return;
      }
      if (event.key === '+' || event.key === '=') {
        setZoom((value) => clampZoom(value, ZOOM_STEP));
        return;
      }
      if (event.key === '-') {
        setZoom((value) => clampZoom(value, -ZOOM_STEP));
        return;
      }
      if (event.key.toLowerCase() === 'h') setTool('hand');
      if (event.key.toLowerCase() === 'r') setTool('rect');
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleMaskState = useCallback(
    (
      hasPaint: boolean,
      undoable: boolean,
      redoable: boolean,
      nextRegions: WatermarkMaskRegion[],
    ) => {
      setPainted(hasPaint);
      setCanUndo(undoable);
      setCanRedo(redoable);
      setRegions(nextRegions);
    },
    [],
  );

  const removeRegion = useCallback((id: number) => {
    painter.current?.remove(id);
  }, []);
  const zoomIn = useCallback(() => setZoom((value) => clampZoom(value, ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom((value) => clampZoom(value, -ZOOM_STEP)), []);

  return {
    painter,
    tool,
    setTool,
    zoom,
    pan,
    setPan,
    painted,
    canUndo,
    canRedo,
    regions,
    handleMaskState,
    removeRegion,
    zoomIn,
    zoomOut,
    reset,
    clear,
  };
}

/**
 * 遮罩产物缓存、遮罩上传与任务投递。
 *
 * 这里不持有任务轮询结果，也不管理编辑器工具状态。
 */
function useMaskSubmission({
  painter,
  run,
}: {
  painter: ReturnType<typeof useMaskEditorState>['painter'];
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

/** 模型选择、实时报价、设置浮层与积分价签。 */
function useWatermarkPricing() {
  const autoCreditLabel = useCreditLabel(CAPABILITY);
  const creditCost = useCreditCost(CAPABILITY);
  const [ratio] = useState('original');
  const [resolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [quoteFingerprint, setQuoteFingerprint] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedModelAvailable, setSelectedModelAvailable] = useState(false);

  const currentQuoteFingerprint = `${selectedModelId}:${JSON.stringify({ ratio, resolution })}`;
  const quoteReady =
    modelQuote !== null &&
    selectedModelAvailable &&
    quoteFingerprint === currentQuoteFingerprint;
  const creditLabel =
    modelQuote === null
      ? creditCost === 0
        ? '限时免费'
        : (autoCreditLabel ?? undefined)
      : modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`;

  const toggleSettings = () => setSettingsOpen((value) => !value);
  const handleModelChange = useCallback((model: PublicModelGroup | null) => {
    setSelectedModelId(model?.id ?? '');
    setSelectedModelAvailable(Boolean(model?.available));
  }, []);

  return {
    ratio,
    resolution,
    settingsOpen,
    toggleSettings,
    quoteReady,
    creditLabel,
    onModelQuoteChange: setModelQuote,
    onQuoteFingerprintChange: setQuoteFingerprint,
    onModelChange: handleModelChange,
  };
}

/** 任务结果归一化与结果灯箱导航。 */
function useWatermarkLightbox(result: ToolResult | null) {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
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
          url: item.url!,
          width: item.width,
          height: item.height,
        })),
    [results],
  );
  const index = lightboxUrl ? items.findIndex((item) => item.url === lightboxUrl) : -1;

  return { results, items, index, url: lightboxUrl, setUrl: setLightboxUrl };
}

/** 去除水印页面的状态组合：只负责连接各单一职责 hook。 */
export function useWatermarkRemove(upload: UploadSpec) {
  const { message } = useApp();
  const mask = useMaskEditorState();
  const availability = useWatermarkAvailability();
  const pricing = useWatermarkPricing();
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '处理结果已生成',
  });
  const maskSubmission = useMaskSubmission({ painter: mask.painter, run });

  const [sourceImage, setSourceImage] = useState<ToolAsset | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const lastSourceIdRef = useRef<string | null>(null);
  const resetMask = mask.reset;
  const clearMask = mask.clear;
  const resetMaskSubmission = maskSubmission.reset;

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
  const lightbox = useWatermarkLightbox(result);

  const canSubmit =
    mask.painted &&
    !maskSubmission.preparing &&
    uploadSlots.images.length > 0 &&
    !uploadSlots.uploading &&
    pricing.quoteReady &&
    !availability.blocked;

  const submitCurrent = async () => {
    if (!canSubmit || submitting) return;
    if (availability.blocked) {
      message.warning(availability.unavailableReason || '该创作工具当前不可提交');
      return;
    }
    setSourceUrl(uploadSlots.images[0]?.url ?? '');
    await maskSubmission.submit(uploadSlots.images);
  };

  const startReannotation = () => {
    clearMask();
    resetMaskSubmission();
    setResult(null);
  };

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
      onState: mask.handleMaskState,
      onRemoveRegion: mask.removeRegion,
      onZoomIn: mask.zoomIn,
      onZoomOut: mask.zoomOut,
    },
    upload: {
      ...uploadSlots,
      sourceImage,
    },
    pricing: {
      ratio: pricing.ratio,
      resolution: pricing.resolution,
      settingsOpen: pricing.settingsOpen,
      toggleSettings: pricing.toggleSettings,
      creditLabel: pricing.creditLabel,
      onModelQuoteChange: pricing.onModelQuoteChange,
      onQuoteFingerprintChange: pricing.onQuoteFingerprintChange,
      onModelChange: pricing.onModelChange,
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
    lightbox: {
      items: lightbox.items,
      index: lightbox.index,
      url: lightbox.url,
      setUrl: lightbox.setUrl,
    },
  };
}
