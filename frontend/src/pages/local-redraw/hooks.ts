/** 局部重绘的页面状态、画布会话与提交链路。 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { useCapabilityRuntime } from '../../hooks/useCapabilityRuntime';
import { useCreditLabel } from '../../hooks/useCreditLabel';
import { useProject } from '../../hooks/useProject';
import { useToolHistory } from '../../hooks/useToolHistory';
import { useToolTask } from '../../hooks/useToolTask';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { useApp } from '../../ui';
import { assetsApi, assetSrc } from './api';
import type { ToolAsset, UploadSpec } from './components';
import {
  CAPABILITY,
  MAX_ANNOTATIONS,
  TOOLS,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  type AnnotationDraft,
  type MaskPainterHandle,
  type MaskState,
  type PaintTool,
  type RegionBounds,
} from './constants';

export { useUploadLimits };
export type { ToolHistoryTask } from '../../hooks/useToolHistory';

export function useLocalRedraw(upload: UploadSpec) {
  const { message } = useApp();
  const { allowedLabel, isSupportedImageFile, validateImageFile } = useUploadLimits();
  const { ensureProject } = useProject();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } = useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '重绘结果已生成',
  });

  const [ratio, setRatio] = useState('original');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [tool, setTool] = useState<PaintTool>('rect');
  const [brush, setBrush] = useState(30);
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [painted, setPainted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  /** 当前有效的画布区域；id 稳定，描述/参考图都按 id 绑定。 */
  const [regions, setRegions] = useState<RegionBounds[]>([]);
  /** 每个区域各有一份描述与可选参考图；删除/重排其它区域不会串位。 */
  const [annotationDrafts, setAnnotationDrafts] = useState<Record<number, AnnotationDraft>>({});
  /** 遮罩上传期间也要禁用按钮 —— 否则连点会传两份遮罩 */
  const [preparing, setPreparing] = useState(false);
  /**
   * 正在上传参考图的区域 id 集合。
   *
   * 多条标注可以并行上传，所有上传结束后才恢复提交。
   */
  const [referenceUploading, setReferenceUploading] = useState<Set<number>>(() => new Set());
  const uploadBusy = referenceUploading.size > 0;
  /** 历史抽屉（窄屏）；桌面右栏折叠由 `historyCollapsed` 控制 */
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  /** 原图真实宽高比；画布按它展示，避免非方图出现额外留白。 */
  const [sourceAspect, setSourceAspect] = useState(1);
  const painter = useRef<MaskPainterHandle | null>(null);
  /*
   * 提交后结果态会卸载标注画布，painter 也随之清空。「重新生成」必须复用
   * 上一次的遮罩快照，否则会误报「请先标注」；同一张源图且遮罩未改时也
   * 复用已上传的素材，避免每次重试都新传一份 PNG。
   */
  const maskBlobRef = useRef<Blob | null>(null);
  const maskAssetIdRef = useRef<string | null>(null);
  const maskSourceIdRef = useRef<string | null>(null);
  const lastSourceIdRef = useRef<string | null>(null);

  const {
    tasks: history,
    loading: historyLoading,
    error: historyError,
    retry: retryHistory,
  } = useToolHistory(CAPABILITY, result?.url);

  const updateAnnotationDraft = (id: number, patch: Partial<AnnotationDraft>) => {
    setAnnotationDrafts((prev) => {
      const current = prev[id] ?? { prompt: '', reference: null };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  };

  const uploadReference = async (id: number, file: File | undefined) => {
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      message.warning(`请选择图片文件（${allowedLabel}）`);
      return;
    }
    const error = await validateImageFile(file);
    if (error) {
      message.error(error);
      return;
    }
    try {
      setReferenceUploading((prev) => new Set(prev).add(id));
      const projectId = await ensureProject();
      const asset = await assetsApi.upload(file, projectId);
      updateAnnotationDraft(id, {
        reference: { id: asset.id, url: assetSrc(asset) ?? '', name: file.name },
      });
    } catch (error) {
      message.error((error as Error).message || '参考图上传失败，请重试');
    } finally {
      setReferenceUploading((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  /** 清掉当前图的遮罩、笔迹状态与结果；源图本身由上传位管理。 */
  const clearMaskSession = useCallback(() => {
    maskBlobRef.current = null;
    maskAssetIdRef.current = null;
    maskSourceIdRef.current = null;
    setPainted(false);
    setCanUndo(false);
    setCanRedo(false);
    setRegions([]);
    setAnnotationDrafts({});
    setZoom(100);
    setPan({ x: 0, y: 0 });
    setResult(null);
  }, [setResult]);

  /** 上传位发生变化时同步源图，并清掉上一张图残留的遮罩与描述。 */
  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0] ?? null;
      const nextId = next?.id ?? null;
      if (lastSourceIdRef.current === nextId) return;
      lastSourceIdRef.current = nextId;
      setSourceAspect(1);
      setLightboxUrl(null);
      clearMaskSession();
      invalidate();
      setReferenceUploading(() => new Set());
    },
    [clearMaskSession, invalidate],
  );

  /**
   * 历史结果回填后清掉上一轮结果态、遮罩缓存与旧标注。
   *
   * useToolUploadSlots 会先把历史产出复制成当前项目的新素材；MaskPainter 因 URL
   * 变化自动重置笔迹。这里把页面级引用和描述一起清掉，避免把上一张图的
   * 区域描述与参考图带到新素材上。
   */
  const handleHistoryReuse = useCallback(() => {
    clearMaskSession();
    setHistoryOpen(false);
  }, [clearMaskSession]);

  const uploads = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });

  const handlePaintState = useCallback((state: MaskState) => {
    setPainted(state.painted);
    setCanUndo(state.canUndo);
    setCanRedo(state.canRedo);
    setRegions(state.regions);
  }, []);

  const handleNaturalSize = useCallback(({ width, height }: { width: number; height: number }) => {
    if (width <= 0 || height <= 0) return;
    const next = width / height;
    setSourceAspect((current) => (Math.abs(current - next) < 0.0001 ? current : next));
  }, []);

  /** 画布拒绝新区域时的提示；引用必须稳定，否则 MaskPainter 的 memo 失效。 */
  const handleRegionLimit = useCallback(() => {
    message.warning(`最多支持 ${MAX_ANNOTATIONS} 个标注区域，请先撤回或删除一个`);
  }, [message]);

  const toggleHistory = useCallback(() => setHistoryCollapsed((value) => !value), []);
  const expandHistory = useCallback(() => setHistoryCollapsed(false), []);
  const openHistoryDrawer = useCallback(() => setHistoryOpen(true), []);
  const closeHistoryDrawer = useCallback(() => setHistoryOpen(false), []);

  const zoomIn = useCallback(() => setZoom((value) => Math.min(ZOOM_MAX, value + ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom((value) => Math.max(ZOOM_MIN, value - ZOOM_STEP)), []);

  const removeAnnotationAt = (id: number) => {
    if (uploadBusy) {
      message.warning('参考图上传中，请稍候再删除标注');
      return;
    }
    const index = regions.findIndex((region) => region.id === id);
    if (index < 0) return;
    painter.current?.removeRegion(id);
    setAnnotationDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  // 快捷键：H/B/E/R/O 切工具，Ctrl+Z 撤回，Ctrl+Shift+Z 恢复，+/- 缩放
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)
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
        setZoom((value) => Math.min(ZOOM_MAX, value + ZOOM_STEP));
        return;
      }
      if (event.key === '-') {
        setZoom((value) => Math.max(ZOOM_MIN, value - ZOOM_STEP));
        return;
      }
      const toolKey = TOOLS.find((item) => item.shortcut.toLowerCase() === event.key.toLowerCase());
      if (toolKey) setTool(toolKey.value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sourceImage = uploads.images[0];
  const blocked = Boolean(token) && capabilityBlocked;
  const filledCount = regions.filter((region) => annotationDrafts[region.id]?.prompt.trim()).length;
  // 上传参考图或遮罩时只禁用提交，保留画布与笔迹。
  const canSubmit =
    Boolean(sourceImage) &&
    painted &&
    regions.length > 0 &&
    filledCount === regions.length &&
    !uploads.uploading &&
    !uploadBusy &&
    !preparing &&
    !blocked;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    const submitRegions = painter.current?.getRegionBounds() ?? regions;
    if (submitRegions.length === 0) {
      message.warning('请先在图片上标注需要重绘的区域');
      return;
    }
    const missingDescription = submitRegions.some(
      (region) => !annotationDrafts[region.id]?.prompt.trim(),
    );
    if (missingDescription) {
      message.warning('请为每个标注区域填写重绘描述');
      return;
    }
    const annotations = submitRegions.map((region, index) => ({
      annotationId: String(region.id),
      label: `标注${index + 1}`,
      instruction: annotationDrafts[region.id]!.prompt.trim(),
      referenceAssetId: annotationDrafts[region.id]?.reference?.id ?? null,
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
    if (maskSourceIdRef.current !== sourceId) {
      maskBlobRef.current = null;
      maskAssetIdRef.current = null;
      maskSourceIdRef.current = sourceId;
    }
    let maskAssetId: string | undefined;
    try {
      setPreparing(true);
      const freshBlob = await painter.current?.toBlob();
      const blob = freshBlob ?? maskBlobRef.current;
      if (!blob) {
        message.warning('请先在图片上标注需要重绘的区域');
        return;
      }
      if (freshBlob) {
        maskBlobRef.current = freshBlob;
        maskAssetIdRef.current = null;
      }
      if (!maskAssetIdRef.current) {
        const projectId = await ensureProject();
        const file = new File([blob], `mask-${Date.now()}.png`, { type: 'image/png' });
        const asset = await assetsApi.upload(file, projectId);
        maskAssetIdRef.current = asset.id;
      }
      maskAssetId = maskAssetIdRef.current;
    } catch (error) {
      message.error((error as Error).message || '遮罩上传失败，请重试');
      return;
    } finally {
      setPreparing(false);
    }

    await run(uploads.images, {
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

  const historyControl = useMemo(
    () => ({ collapsed: historyCollapsed, toggle: toggleHistory, reuseTask: uploads.reuseHistoryTask }),
    [historyCollapsed, toggleHistory, uploads.reuseHistoryTask],
  );
  const results = result ? [result] : [];
  const resultImage = result?.status === 'succeeded' && result.modality !== 'video' ? result : null;
  const lightboxItem =
    lightboxUrl && resultImage?.url === lightboxUrl
      ? {
          id: resultImage.assetId ?? lightboxUrl,
          url: lightboxUrl,
          width: resultImage.width,
          height: resultImage.height,
        }
      : lightboxUrl && sourceImage?.url === lightboxUrl
        ? { id: sourceImage.id, url: lightboxUrl, alt: '待重绘商品' }
        : null;

  return {
    uploads,
    sourceImage,
    results,
    lightboxItem,
    setLightboxUrl,
    stage: {
      tool,
      brush,
      zoom,
      pan,
      aspect: sourceAspect,
      submitting,
      canUndo,
      canRedo,
      busy: uploadBusy,
      painter,
      onToolChange: setTool,
      onBrushChange: setBrush,
      onPanChange: setPan,
      onRegionLimit: handleRegionLimit,
      onPaintState: handlePaintState,
      onNaturalSize: handleNaturalSize,
      onZoomIn: zoomIn,
      onZoomOut: zoomOut,
    },
    annotations: {
      regions,
      drafts: annotationDrafts,
      filledCount,
      uploadBusy,
      referenceUploading,
      onRemove: removeAnnotationAt,
      onDraftChange: updateAnnotationDraft,
      onUploadReference: uploadReference,
    },
    historyControl,
    history: {
      tasks: history,
      loading: historyLoading,
      error: historyError,
      collapsed: historyCollapsed,
      drawerOpen: historyOpen,
      onToggle: toggleHistory,
      onExpand: expandHistory,
      onOpenDrawer: openHistoryDrawer,
      onCloseDrawer: closeHistoryDrawer,
      onRetry: retryHistory,
    },
    ratio,
    setRatio,
    resolution,
    setResolution,
    settingsOpen,
    toggleSettings: () => setSettingsOpen((open) => !open),
    blocked,
    unavailableReason,
    creditLabel,
    submitting,
    canSubmit,
    submit,
    reannotate: clearMaskSession,
  };
}

export type LocalRedrawController = ReturnType<typeof useLocalRedraw>;
