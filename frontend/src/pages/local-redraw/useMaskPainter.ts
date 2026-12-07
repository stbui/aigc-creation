/**
 * `MaskPainter` 的画布逻辑层。
 *
 * 指针手势、会话推进、舞台适配与光标定位都在这里；`MaskPainter.tsx` 只把
 * 返回值映射成 JSX。这样画布组件保持「渲染 + 事件绑定」，状态机不散在 JSX 中。
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import {
  RESIZE_HANDLES,
  type Mark,
  type MaskPainterHandle,
  type MaskState,
  type PaintTool,
  type ResizeHandle,
} from './constants';
import { MaskSession, sampleStrokeDots, sourcePoint } from './utils';

interface UseMaskPainterOptions {
  tool: PaintTool;
  brush: number;
  zoom: number;
  pan: { x: number; y: number };
  disabled?: boolean;
  maxRegions: number;
  onPanChange: (pan: { x: number; y: number }) => void;
  onRegionLimit: () => void;
  /** 有可提交的涂抹 / 可撤回 / 可恢复 / 当前有效标注区域 */
  onChange: (state: MaskState) => void;
  /** 原图加载后回传真实像素尺寸，供外层画布按图片比例布局。 */
  onNaturalSize?: (size: { width: number; height: number }) => void;
  handleRef: { current: MaskPainterHandle | null };
}

export function useMaskPainter({
  tool,
  brush,
  zoom,
  pan,
  disabled = false,
  maxRegions,
  onPanChange,
  onRegionLimit,
  onChange,
  onNaturalSize,
  handleRef,
}: UseMaskPainterOptions) {
  const transformRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLElement | null>(null);
  /** 手势开始时缓存的画框矩形；逐次 pointermove 读取会强制重排。 */
  const gestureRectRef = useRef<DOMRect | null>(null);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const naturalRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const [fittedSize, setFittedSize] = useState<{ width: number; height: number } | null>(null);

  const sessionRef = useRef<MaskSession | null>(null);
  if (!sessionRef.current) sessionRef.current = new MaskSession();
  const session = sessionRef.current;

  /* 会话每推进一帧，叠层就重算一次；选中态 / 连续手势都走这条通道。 */
  const version = useSyncExternalStore(session.subscribe, session.getVersion, session.getVersion);
  const overlay = useMemo(() => session.getOverlayModel(), [session, version]);

  useEffect(() => {
    session.setOptions({ maxRegions, onRegionLimit });
  }, [session, maxRegions, onRegionLimit]);

  /* 离散状态才回传页面；连续手势只刷新叠层，避免整页按帧重渲染。 */
  useEffect(() => session.onStateChange(onChange), [session, onChange]);

  useEffect(() => () => session.dispose(), [session]);

  /**
   * 把原图等比装进外层画布舞台。
   *
   * 外层宽高比由图片真实尺寸驱动；这里再按实际可用宽高收缩一次，
   * 用于抵消边框、缩放和窗口变化，确保图片、交互 canvas、DOM 标注层始终重合。
   */
  const fitToStage = useCallback(() => {
    const stage = stageRef.current;
    const wrap = stage?.parentElement;
    const { w, h } = naturalRef.current;
    if (!wrap || w <= 0 || h <= 0) return;
    const availableWidth = wrap.clientWidth;
    const availableHeight = wrap.clientHeight;
    if (availableWidth <= 0 || availableHeight <= 0) return;
    const scale = Math.min(availableWidth / w, availableHeight / h);
    const round = (value: number) => Math.round(value * 100) / 100;
    const width = Math.max(1, round(w * scale));
    const height = Math.max(1, round(h * scale));
    setFittedSize((prev) =>
      prev && Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
        ? prev
        : { width, height },
    );
  }, []);

  useEffect(() => {
    const wrap = stageRef.current?.parentElement;
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => fitToStage());
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [fitToStage]);

  /* 缩放 / 平移都会改变画框矩形，手势期间缓存的坐标基准必须作废。 */
  useEffect(() => {
    gestureRectRef.current = null;
  }, [zoom, pan]);

  /** 当前笔刷在原图像素下的线宽。 */
  const lineWidth = useCallback(() => {
    const w = naturalRef.current.w;
    const displayWidth = transformRef.current?.offsetWidth || 1;
    const scale = Math.max(zoom / 100, 0.01);
    return Math.max(2, (brush * (w / Math.max(displayWidth, 1))) / scale);
  }, [brush, zoom]);

  /** 指针坐标 → 原图像素坐标；缩放与舞台适配都由 DOMRect 自动折算。 */
  const pointFromClient = useCallback((clientX: number, clientY: number) => {
    const { w, h } = naturalRef.current;
    const rect = gestureRectRef.current ?? frameRef.current?.getBoundingClientRect() ?? null;
    return sourcePoint(clientX, clientY, rect, w, h) ?? { x: 0, y: 0 };
  }, []);

  const pointOf = (e: ReactPointerEvent<HTMLCanvasElement>) =>
    pointFromClient(e.clientX, e.clientY);

  /**
   * 笔刷光标直接改样式，不走 state。
   *
   * 光标跟随 pointermove，每个事件都 setState 会把整个 DOM 叠层额外重渲染
   * 一遍；这里只碰一个节点的 left/top，绘制路径上的 React 渲染保持不变。
   */
  const updateCursor = useCallback((point: { x: number; y: number } | null) => {
    const el = cursorRef.current;
    if (!el) return;
    const { w, h } = naturalRef.current;
    if (!point || w <= 0 || h <= 0) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    el.style.left = `${(point.x / w) * 100}%`;
    el.style.top = `${(point.y / h) * 100}%`;
  }, []);

  const setup = useCallback(
    (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      naturalRef.current = { w, h };
      onNaturalSize?.({ width: w, height: h });
      gestureRectRef.current = null;
      updateCursor(null);
      session.setSourceSize(w, h);
      fitToStage();
    },
    [fitToStage, onNaturalSize, session, updateCursor],
  );

  useEffect(() => {
    handleRef.current = {
      toBlob: () => session.toBlob(),
      clear: () => session.clear(),
      undo: () => session.undo(),
      redo: () => session.redoStep(),
      getRegionCount: () => session.getRegionCount(),
      getRegionBounds: () => session.getRegionBounds(),
      removeRegion: (id: number) => session.removeRegion(id),
    };
    return () => {
      handleRef.current = null;
    };
  }, [handleRef, session]);

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'hand') {
      panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      return;
    }
    /* 画框在本次手势内不会移动，缓存矩形避免每次 pointermove 强制重排。 */
    gestureRectRef.current = frameRef.current?.getBoundingClientRect() ?? null;
    const point = pointOf(e);
    if (tool === 'brush' || tool === 'eraser') session.beginGesture(tool, point, lineWidth());
    else session.beginGesture(tool, point);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    if (tool === 'hand' && panStartRef.current) {
      onPanChange({
        x: panStartRef.current.panX + e.clientX - panStartRef.current.x,
        y: panStartRef.current.panY + e.clientY - panStartRef.current.y,
      });
      return;
    }
    if (!session.isGesturing()) return;
    session.extendGesture(pointOf(e));
  };

  const onPointerUp = () => {
    if (disabled) return;
    panStartRef.current = null;
    gestureRectRef.current = null;
    session.endGesture();
  };

  const onPointerCancel = () => {
    if (disabled) return;
    panStartRef.current = null;
    gestureRectRef.current = null;
    session.cancelGesture();
  };

  const beginMarkInteraction = (
    e: ReactPointerEvent<HTMLElement>,
    mark: Mark,
    mode: 'move' | 'resize',
    handle?: ResizeHandle,
  ) => {
    if (disabled) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    gestureRectRef.current = frameRef.current?.getBoundingClientRect() ?? null;
    const started = session.beginDrag(mark.id, mode, pointFromClient(e.clientX, e.clientY), handle);
    if (started) e.currentTarget.setPointerCapture(e.pointerId);
    else gestureRectRef.current = null;
  };

  const onMarkPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (disabled) return;
    if (!session.isDragging()) return;
    e.stopPropagation();
    session.extendDrag(pointFromClient(e.clientX, e.clientY));
  };

  const endMarkInteraction = (e: ReactPointerEvent<HTMLElement>) => {
    if (disabled) return;
    if (!session.isDragging()) return;
    e.stopPropagation();
    session.endDrag();
    gestureRectRef.current = null;
  };

  const onFramePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (tool === 'brush' || tool === 'eraser') {
      updateCursor(pointFromClient(e.clientX, e.clientY));
    }
  };

  const onFramePointerLeave = () => updateCursor(null);

  const onImageLoad = (image: HTMLImageElement) =>
    setup(image.naturalWidth, image.naturalHeight);

  const sourceWidth = Math.max(naturalRef.current.w, 1);
  const sourceHeight = Math.max(naturalRef.current.h, 1);

  return {
    stageRef,
    transformRef,
    frameRef,
    cursorRef,
    fittedSize,
    overlay,
    sourceWidth,
    sourceHeight,
    cursorWidth: (lineWidth() / sourceWidth) * 100,
    handles: RESIZE_HANDLES,
    sampleStrokeDots,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    beginMarkInteraction,
    onMarkPointerMove,
    endMarkInteraction,
    onFramePointerMove,
    onFramePointerLeave,
    onImageLoad,
  };
}
