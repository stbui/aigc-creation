/**
 * 去除水印页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 本文件持有遮罩会话、上传位、模型报价与任务提交的页面状态。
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

export function useWatermarkRemove(upload: UploadSpec) {
  const { message } = useApp();
  const { ensureProject } = useProject();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime(CAPABILITY);
  const autoCreditLabel = useCreditLabel(CAPABILITY);
  const creditCost = useCreditCost(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '处理结果已生成',
  });

  const painter = useRef<WatermarkMaskHandle | null>(null);
  const maskBlobRef = useRef<Blob | null>(null);
  const maskAssetIdRef = useRef<string | null>(null);
  const maskSourceIdRef = useRef<string | null>(null);
  const lastSourceIdRef = useRef<string | null>(null);

  const [tool, setTool] = useState<WatermarkMaskTool>('rect');
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [painted, setPainted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [regions, setRegions] = useState<WatermarkMaskRegion[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [sourceImage, setSourceImage] = useState<ToolAsset | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [ratio] = useState('original');
  const [resolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [quoteFingerprint, setQuoteFingerprint] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedModelAvailable, setSelectedModelAvailable] = useState(false);

  const resetMaskSession = useCallback(() => {
    maskBlobRef.current = null;
    maskAssetIdRef.current = null;
    maskSourceIdRef.current = null;
    setPainted(false);
    setCanUndo(false);
    setCanRedo(false);
    setRegions([]);
    setZoom(ZOOM_DEFAULT);
    setPan({ x: 0, y: 0 });
    setTool('rect');
  }, []);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0] ?? null;
      setSourceImage(next);
      if (lastSourceIdRef.current === (next?.id ?? null)) return;
      lastSourceIdRef.current = next?.id ?? null;
      resetMaskSession();
      setSourceUrl('');
      setResult(null);
      invalidate();
    },
    [invalidate, resetMaskSession, setResult],
  );

  const handleHistoryReuse = useCallback(() => {
    painter.current?.clear();
    resetMaskSession();
    setSourceUrl('');
    setResult(null);
  }, [resetMaskSession, setResult]);

  const {
    allowedAccept,
    images,
    uploading,
    mobileOpen,
    setMobileOpen,
    library,
    pickFromLibrary,
    uploadFiles,
    removeImage,
    addMobileAssets,
    reuseHistoryTask,
  } = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });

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

  const submit = useCallback(
    async (inputs: ToolAsset[]) => {
      setSourceUrl(inputs[0]?.url ?? '');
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
    [ensureProject, message, run],
  );

  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );
  const lightboxItems = useMemo(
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
  const lightboxIndex = lightboxUrl
    ? lightboxItems.findIndex((item) => item.url === lightboxUrl)
    : -1;

  const blocked = Boolean(token) && capabilityBlocked;
  const currentQuoteFingerprint = `${selectedModelId}:${JSON.stringify({ ratio, resolution })}`;
  const quoteReady =
    modelQuote !== null &&
    selectedModelAvailable &&
    quoteFingerprint === currentQuoteFingerprint;
  const canSubmit =
    painted && !preparing && images.length > 0 && !uploading && quoteReady && !blocked;
  const creditLabel =
    modelQuote === null
      ? creditCost === 0
        ? '限时免费'
        : (autoCreditLabel ?? undefined)
      : modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`;

  const submitCurrent = async () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    await submit(images);
  };

  const startReannotation = () => {
    painter.current?.clear();
    resetMaskSession();
    setResult(null);
  };

  const removeRegion = useCallback((id: number) => {
    painter.current?.remove(id);
  }, []);
  const zoomIn = useCallback(() => setZoom((value) => clampZoom(value, ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom((value) => clampZoom(value, -ZOOM_STEP)), []);
  const handleModelChange = useCallback((model: PublicModelGroup | null) => {
    setSelectedModelId(model?.id ?? '');
    setSelectedModelAvailable(Boolean(model?.available));
  }, []);

  return {
    allowedAccept,
    images,
    uploading,
    mobileOpen,
    setMobileOpen,
    library,
    pickFromLibrary,
    uploadFiles,
    removeImage,
    addMobileAssets,
    reuseHistoryTask,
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
    sourceImage,
    sourceUrl,
    lightboxUrl,
    setLightboxUrl,
    lightboxItems,
    lightboxIndex,
    ratio,
    resolution,
    settingsOpen,
    setSettingsOpen,
    onModelQuoteChange: setModelQuote,
    onQuoteFingerprintChange: setQuoteFingerprint,
    onModelChange: handleModelChange,
    handleMaskState,
    removeRegion,
    zoomIn,
    zoomOut,
    blocked,
    unavailableReason,
    submitting,
    result,
    results,
    canSubmit,
    creditLabel,
    submitCurrent,
    startReannotation,
  };
}
