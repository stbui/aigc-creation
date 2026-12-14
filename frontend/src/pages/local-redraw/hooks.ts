/**
 * 局部重绘页面的 Hook 入口。
 *
 * 按职责拆分，再由 `useLocalRedraw` 组合成页面唯一的 controller：
 * - `useMaskSession`     画布会话：工具 / 画笔 / 缩放 / 平移 / 区域 / 快捷键
 * - `useAnnotations`     标注编辑：逐区描述草稿与参考图上传
 * - `useRedrawSettings`  生成参数：比例 / 分辨率 / 设置浮层
 * - `useRedrawHistory`   历史记录：折叠 / 窄屏抽屉
 * - `useMaskCache.ts`    遮罩素材缓存
 * - `useRedrawSubmit.ts` 写操作：遮罩上传 + 任务提交
 * - `useMaskPainter.ts`  画布组件 `MaskPainter` 的指针与会话逻辑
 *
 * 约定：hook 不含 JSX，不直接操作页面 DOM；纯函数放 `utils.ts`，接口在 `api.ts`。
 * 写操作只出现在 `useRedrawSubmit` 与 `useAnnotations`，其余 hook 只读状态。
 */
import { useToolDraft } from '../../hooks/useToolDraft';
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
import { useMaskCache } from './useMaskCache';
import { useRedrawSubmit } from './useRedrawSubmit';

export { useUploadLimits };
export type { ToolHistoryTask } from '../../hooks/useToolHistory';

/* -------------------------------------------------------------------------- */
/* 画布会话                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * 画布交互状态：工具、画笔、缩放、平移与当前有效区域。
 *
 * 只管画布本身；遮罩导出与提交在 `useRedrawSubmit`，描述草稿在 `useAnnotations`。
 */
function useMaskSession() {
  const { message } = useApp();
  const [tool, setTool] = useState<PaintTool>('rect');
  const [brush, setBrush] = useState(30);
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [painted, setPainted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  /** 当前有效的画布区域；id 稳定，描述/参考图都按 id 绑定。 */
  const [regions, setRegions] = useState<RegionBounds[]>([]);
  /** 原图真实宽高比；画布按它展示，避免非方图出现额外留白。 */
  const [sourceAspect, setSourceAspect] = useState(1);
  const painter = useRef<MaskPainterHandle | null>(null);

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

  const zoomIn = useCallback(() => setZoom((value) => Math.min(ZOOM_MAX, value + ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom((value) => Math.max(ZOOM_MIN, value - ZOOM_STEP)), []);

  /** 清掉当前图的笔迹与视口状态；结果与素材缓存由调用方分别处理。 */
  const resetView = useCallback(() => {
    setPainted(false);
    setCanUndo(false);
    setCanRedo(false);
    setRegions([]);
    setZoom(100);
    setPan({ x: 0, y: 0 });
  }, []);

  const resetAspect = useCallback(() => setSourceAspect(1), []);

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

  return {
    tool,
    brush,
    zoom,
    pan,
    painted,
    canUndo,
    canRedo,
    regions,
    aspect: sourceAspect,
    painter,
    onToolChange: setTool,
    onBrushChange: setBrush,
    onPanChange: setPan,
    onRegionLimit: handleRegionLimit,
    onPaintState: handlePaintState,
    onNaturalSize: handleNaturalSize,
    onZoomIn: zoomIn,
    onZoomOut: zoomOut,
    resetView,
    resetAspect,
  };
}

/* -------------------------------------------------------------------------- */
/* 标注编辑                                                                    */
/* -------------------------------------------------------------------------- */

interface AnnotationsOptions {
  painter: { current: MaskPainterHandle | null };
  regions: RegionBounds[];
}

/** 每个区域各有一份描述与可选参考图；删除/重排其它区域不会串位。 */
function useAnnotations({ painter, regions }: AnnotationsOptions) {
  const { message } = useApp();
  const { allowedLabel, isSupportedImageFile, validateImageFile } = useUploadLimits();
  const { ensureProject } = useProject();

  const [{ drafts }, { drafts: setDrafts }] = useToolDraft(() => ({
    drafts: {} as Record<number, AnnotationDraft>,
  }));
  /**
   * 正在上传参考图的区域 id 集合。
   *
   * 多条标注可以并行上传，所有上传结束后才恢复提交。
   */
  const [referenceUploading, setReferenceUploading] = useState<Set<number>>(() => new Set());
  const uploadBusy = referenceUploading.size > 0;

  const updateDraft = (id: number, patch: Partial<AnnotationDraft>) => {
    setDrafts((prev) => {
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
      updateDraft(id, {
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

  const remove = (id: number) => {
    if (uploadBusy) {
      message.warning('参考图上传中，请稍候再删除标注');
      return;
    }
    const index = regions.findIndex((region) => region.id === id);
    if (index < 0) return;
    painter.current?.removeRegion(id);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  /** 清掉所有描述草稿；上传中的参考图由 `resetUploading` 单独清理。 */
  const reset = useCallback(() => setDrafts({}), []);
  const resetUploading = useCallback(() => setReferenceUploading(() => new Set()), []);

  const filledCount = regions.filter((region) => drafts[region.id]?.prompt.trim()).length;

  return {
    drafts,
    referenceUploading,
    uploadBusy,
    filledCount,
    updateDraft,
    uploadReference,
    remove,
    reset,
    resetUploading,
  };
}

/* -------------------------------------------------------------------------- */
/* 生成设置                                                                    */
/* -------------------------------------------------------------------------- */

/** 生成参数：比例、分辨率与设置浮层开合。 */
function useRedrawSettings() {
  const [{ ratio, resolution }, { ratio: setRatio, resolution: setResolution }] = useToolDraft(() => ({
    ratio: 'original',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const toggleSettings = useCallback(() => setSettingsOpen((open) => !open), []);

  return { ratio, setRatio, resolution, setResolution, settingsOpen, toggleSettings };
}

/* -------------------------------------------------------------------------- */
/* 历史记录                                                                    */
/* -------------------------------------------------------------------------- */

/** 历史取数复用共享 `useToolHistory`；本 hook 只加持折叠与窄屏抽屉状态。 */
function useRedrawHistory(resultUrl?: string) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { tasks, loading, error, retry } = useToolHistory(CAPABILITY, resultUrl);

  const toggle = useCallback(() => setCollapsed((value) => !value), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  /**
   * 浮动按钮：窄屏没有右栏，改用抽屉；桌面把收起的右栏展开。
   *
   * 视口判定留在 hook，展示组件只转发点击。
   */
  const toggleFromFloat = useCallback(() => {
    if (window.matchMedia('(max-width: 1200px)').matches) setDrawerOpen(true);
    else setCollapsed(false);
  }, []);

  return {
    tasks,
    loading,
    error,
    retry,
    collapsed,
    drawerOpen,
    toggle,
    closeDrawer,
    toggleFromFloat,
  };
}

/* -------------------------------------------------------------------------- */
/* 组合器                                                                      */
/* -------------------------------------------------------------------------- */

export function useLocalRedraw(upload: UploadSpec) {
  const { message } = useApp();
  const { ensureProject } = useProject();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } = useCapabilityRuntime(CAPABILITY);
  const creditLabel = useCreditLabel(CAPABILITY);
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: CAPABILITY,
    successMessage: '重绘结果已生成',
  });

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const maskCache = useMaskCache();
  const mask = useMaskSession();
  const annotations = useAnnotations({ painter: mask.painter, regions: mask.regions });
  const history = useRedrawHistory(result?.url);
  const settings = useRedrawSettings();

  /** 清掉当前图的遮罩、描述与结果；源图本身由上传位管理。 */
  const clearMaskSession = useCallback(() => {
    maskCache.reset();
    mask.resetView();
    annotations.reset();
    setResult(null);
  }, [maskCache.reset, mask.resetView, annotations.reset, setResult]);

  /** 上传位发生变化时同步源图，并清掉上一张图残留的遮罩与描述。 */
  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0] ?? null;
      const nextId = next?.id ?? null;
      if (maskCache.lastSourceIdRef.current === nextId) return;
      maskCache.lastSourceIdRef.current = nextId;
      mask.resetAspect();
      setLightboxUrl(null);
      clearMaskSession();
      invalidate();
      annotations.resetUploading();
    },
    [
      annotations.resetUploading,
      clearMaskSession,
      invalidate,
      mask.resetAspect,
      maskCache.lastSourceIdRef,
    ],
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
    history.closeDrawer();
  }, [clearMaskSession, history.closeDrawer]);

  const uploads = useToolUploadSlots({
    upload,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });

  const sourceImage = uploads.images[0];
  const blocked = Boolean(token) && capabilityBlocked;

  const { canSubmit, submit } = useRedrawSubmit({
    images: uploads.images,
    sourceImage,
    uploading: uploads.uploading,
    painted: mask.painted,
    regions: mask.regions,
    drafts: annotations.drafts,
    painter: mask.painter,
    maskCache,
    brush: mask.brush,
    ratio: settings.ratio,
    resolution: settings.resolution,
    blocked,
    submitting,
    uploadBusy: annotations.uploadBusy,
    run,
    notice: message,
    ensureProject,
  });

  const historyControl = useMemo(
    () => ({
      collapsed: history.collapsed,
      toggle: history.toggle,
      reuseTask: uploads.reuseHistoryTask,
    }),
    [history.collapsed, history.toggle, uploads.reuseHistoryTask],
  );

  const results = result ? [result] : [];
  const resultImage = result?.status === 'succeeded' && result.modality !== 'video' ? result : null;
  const lightboxItem =
    lightboxUrl && resultImage?.url === lightboxUrl
      ? {
          id: resultImage.assetId ?? lightboxUrl,
          assetId: resultImage.assetId ?? lightboxUrl,
          url: lightboxUrl,
          width: resultImage.width,
          height: resultImage.height,
        }
      : lightboxUrl && sourceImage?.url === lightboxUrl
        ? { id: sourceImage.id, assetId: sourceImage.id, url: lightboxUrl, alt: '待重绘商品' }
        : null;

  return {
    uploads,
    sourceImage,
    results,
    lightboxItem,
    setLightboxUrl,
    stage: {
      tool: mask.tool,
      brush: mask.brush,
      zoom: mask.zoom,
      pan: mask.pan,
      aspect: mask.aspect,
      submitting,
      canUndo: mask.canUndo,
      canRedo: mask.canRedo,
      busy: annotations.uploadBusy,
      painter: mask.painter,
      onToolChange: mask.onToolChange,
      onBrushChange: mask.onBrushChange,
      onPanChange: mask.onPanChange,
      onRegionLimit: mask.onRegionLimit,
      onPaintState: mask.onPaintState,
      onNaturalSize: mask.onNaturalSize,
      onZoomIn: mask.onZoomIn,
      onZoomOut: mask.onZoomOut,
    },
    annotations: {
      regions: mask.regions,
      drafts: annotations.drafts,
      filledCount: annotations.filledCount,
      uploadBusy: annotations.uploadBusy,
      referenceUploading: annotations.referenceUploading,
      onRemove: annotations.remove,
      onDraftChange: annotations.updateDraft,
      onUploadReference: annotations.uploadReference,
    },
    historyControl,
    history: {
      tasks: history.tasks,
      loading: history.loading,
      error: history.error,
      collapsed: history.collapsed,
      drawerOpen: history.drawerOpen,
      onToggle: history.toggle,
      onToggleFromFloat: history.toggleFromFloat,
      onCloseDrawer: history.closeDrawer,
      onRetry: history.retry,
    },
    ratio: settings.ratio,
    setRatio: settings.setRatio,
    resolution: settings.resolution,
    setResolution: settings.setResolution,
    settingsOpen: settings.settingsOpen,
    toggleSettings: settings.toggleSettings,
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
