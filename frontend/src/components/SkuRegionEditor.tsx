import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  boundsOfPoints,
  clamp01,
  createRegionId,
  MAX_HISTORY,
  MIN_SIZE,
  normalizeBox,
  resizeBox,
  round4,
  type Draft,
  type Interaction,
  type Point,
  type SkuHandle as Handle,
  type SkuRegion,
  type SkuTool as Tool,
} from '../lib/skuRegionGeometry';
import { useApp } from '../ui';
import { SkuRegionEditorToolbar } from './SkuRegionEditorToolbar';
import { SkuRegionOverlay } from './SkuRegionOverlay';

/** 区域坐标模型与几何运算的唯一来源是 `lib/skuRegionGeometry`，此处按原路径再导出。 */
export type { SkuRegion, SkuRegionPoint, SkuRegionType } from '../lib/skuRegionGeometry';

interface Props {
  url: string;
  alt?: string;
  regions: SkuRegion[];
  max?: number;
  /** 区域提交即回调（拖动结束、新建、删除、撤销都会触发） */
  onChange: (regions: SkuRegion[]) => void;
}

/**
 * 内嵌在「创作画布」里的模板图框选编辑器。
 *
 * 2026-12-14 由 `SkuRegionEditorModal` 的对话框体内联而来：操作条、画布与
 * 状态提示都留在画布页签内，区域变化即时回写草稿，不再经由弹窗确认。
 * 区域本身受控（`regions` + `onChange`），内部只保留绘制工具、选中项、
 * 撤销栈与拖动过程中的临时几何。
 *
 * 画布按归一化坐标叠加区域框，因此帧尺寸必须等于图片「contain」后的实际
 * 显示尺寸：用舞台尺寸与原图尺寸反算等比缩放后的媒体框，区域框相对它定位。
 */
export function SkuRegionEditor({
  url,
  alt = 'SKU 模板图',
  regions,
  max = 3,
  onChange,
}: Props) {
  const { message } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  const interactionRef = useRef<Interaction | null>(null);
  const panRef = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);
  const draftRef = useRef<Draft | null>(null);

  const regionsRef = useRef(regions);
  regionsRef.current = regions;

  /** 拖动 / 缩放过程中的临时几何，松手后回写 `onChange` */
  const [live, setLive] = useState<SkuRegion[] | null>(null);
  const liveRef = useRef<SkuRegion[] | null>(null);

  const [past, setPast] = useState<SkuRegion[][]>([]);
  const [future, setFuture] = useState<SkuRegion[][]>([]);
  const [tool, setTool] = useState<Tool>('rect');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState(18);
  const [zoom, setZoom] = useState(1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [stage, setStage] = useState<{ width: number; height: number } | null>(null);

  const shown = live ?? regions;

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) setStage({ width: box.width, height: box.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const media =
    natural && stage && stage.width > 0 && stage.height > 0
      ? (() => {
          const scale = Math.min(stage.width / natural.width, stage.height / natural.height);
          return { width: natural.width * scale, height: natural.height * scale };
        })()
      : null;

  const commit = useCallback(
    (next: SkuRegion[]) => {
      setPast((items) => [...items, regionsRef.current].slice(-MAX_HISTORY));
      setFuture([]);
      onChange(next);
    },
    [onChange],
  );

  const removeRegion = useCallback(
    (id: string) => {
      commit(regionsRef.current.filter((region) => region.id !== id));
      setSelectedId((current) => (current === id ? null : current));
    },
    [commit],
  );

  const undo = useCallback(() => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([regionsRef.current, ...future].slice(0, MAX_HISTORY));
    onChange(previous);
    setSelectedId((current) => (current && previous.some((region) => region.id === current) ? current : null));
  }, [future, onChange, past]);

  const redo = useCallback(() => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast([...past, regionsRef.current].slice(-MAX_HISTORY));
    onChange(next);
    setSelectedId((current) => (current && next.some((region) => region.id === current) ? current : null));
  }, [future, onChange, past]);

  const focusCanvas = () => rootRef.current?.focus({ preventScroll: true });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
    if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
      event.preventDefault();
      removeRegion(selectedId);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }
  };

  const pointOf = (event: ReactPointerEvent<HTMLElement>): Point => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clamp01((event.clientX - rect.left) / Math.max(rect.width, 1)),
      y: clamp01((event.clientY - rect.top) / Math.max(rect.height, 1)),
    };
  };

  const startPan = (event: ReactPointerEvent<HTMLElement>) => {
    const element = stageRef.current;
    if (!element) return;
    panRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: element.scrollLeft,
      top: element.scrollTop,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const startDraft = (event: ReactPointerEvent<HTMLDivElement>, type: 'rect' | 'ellipse' | 'brush') => {
    if (regionsRef.current.length >= max) {
      message.warning(`最多框选 ${max} 个变体区域`);
      return;
    }
    const point = pointOf(event);
    const next: Draft = {
      type,
      startX: point.x,
      startY: point.y,
      currentX: point.x,
      currentY: point.y,
      points: type === 'brush' ? [{ x: point.x, y: point.y }] : [],
    };
    draftRef.current = next;
    setDraft(next);
    setSelectedId(null);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onFramePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    focusCanvas();
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (tool === 'hand') {
      startPan(event);
      return;
    }
    if (tool === 'rect' || tool === 'ellipse' || tool === 'brush') {
      startDraft(event, tool);
    }
  };

  const onRegionPointerDown = (event: ReactPointerEvent<HTMLDivElement>, region: SkuRegion) => {
    event.stopPropagation();
    focusCanvas();
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    setSelectedId(region.id);
    if (tool === 'eraser') {
      removeRegion(region.id);
      return;
    }
    if (tool !== 'hand') return;
    interactionRef.current = {
      kind: 'move',
      id: region.id,
      pointerId: event.pointerId,
      start: pointOf(event),
      original: region,
      snapshot: regionsRef.current,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandlePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    region: SkuRegion,
    handle: Handle,
  ) => {
    event.stopPropagation();
    focusCanvas();
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    setSelectedId(region.id);
    interactionRef.current = {
      kind: 'resize',
      id: region.id,
      pointerId: event.pointerId,
      start: pointOf(event),
      original: region,
      snapshot: regionsRef.current,
      handle,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const setLiveRegions = (next: SkuRegion[]) => {
    liveRef.current = next;
    setLive(next);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      const element = stageRef.current;
      if (!element) return;
      element.scrollLeft = pan.left - (event.clientX - pan.x);
      element.scrollTop = pan.top - (event.clientY - pan.y);
      return;
    }

    const interaction = interactionRef.current;
    if (interaction && interaction.pointerId === event.pointerId) {
      const point = pointOf(event);
      const dx = point.x - interaction.start.x;
      const dy = point.y - interaction.start.y;
      const base = liveRef.current ?? regionsRef.current;
      setLiveRegions(
        base.map((region) => {
          if (region.id !== interaction.id) return region;
          if (interaction.kind === 'move') {
            const x = round4(Math.min(1 - interaction.original.width, Math.max(0, interaction.original.x + dx)));
            const y = round4(Math.min(1 - interaction.original.height, Math.max(0, interaction.original.y + dy)));
            return { ...interaction.original, x, y };
          }
          return resizeBox(interaction.original, interaction.handle!, dx, dy);
        }),
      );
      return;
    }

    const current = draftRef.current;
    if (!current) return;
    const point = pointOf(event);
    const next: Draft = {
      ...current,
      currentX: point.x,
      currentY: point.y,
    };
    if (current.type === 'brush') {
      const last = current.points[current.points.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 0.0025) {
        next.points = [...current.points, { x: round4(point.x), y: round4(point.y) }];
      }
    }
    draftRef.current = next;
    setDraft(next);
  };

  const finishInteraction = () => {
    const interaction = interactionRef.current;
    if (!interaction) return;
    interactionRef.current = null;
    const next = liveRef.current;
    liveRef.current = null;
    setLive(null);
    /* 只是点选、没有拖动时不写入撤销栈，也不回写草稿 */
    if (!next) return;
    setPast((items) => [...items, interaction.snapshot].slice(-MAX_HISTORY));
    setFuture([]);
    onChange(next);
  };

  const finishDraft = () => {
    const current = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (!current) return;

    let next: SkuRegion | null = null;
    if (current.type === 'brush') {
      const bounds = boundsOfPoints(current.points);
      if (bounds && bounds.width >= MIN_SIZE && bounds.height >= MIN_SIZE) {
        next = {
          id: createRegionId(),
          type: 'brush',
          ...bounds,
          points: current.points,
        };
      }
    } else {
      const box = normalizeBox(
        { x: current.startX, y: current.startY },
        { x: current.currentX, y: current.currentY },
      );
      if (box.width >= MIN_SIZE && box.height >= MIN_SIZE) {
        next = { id: createRegionId(), type: current.type, ...box };
      }
    }

    if (!next) {
      message.warning('框选区域太小，请拖拽出更大的范围');
      return;
    }
    commit([...regionsRef.current, next]);
    setSelectedId(next.id);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      panRef.current = null;
      return;
    }
    if (interactionRef.current) {
      finishInteraction();
      return;
    }
    finishDraft();
  };

  const cancelPointer = () => {
    panRef.current = null;
    interactionRef.current = null;
    draftRef.current = null;
    liveRef.current = null;
    setLive(null);
    setDraft(null);
  };

  const draftBox =
    draft && draft.type !== 'brush'
      ? normalizeBox(
          { x: draft.startX, y: draft.startY },
          { x: draft.currentX, y: draft.currentY },
        )
      : null;

  const frameCursor: Record<Tool, string> = {
    hand: 'cursor-grab',
    rect: 'cursor-crosshair',
    ellipse: 'cursor-crosshair',
    brush: 'cursor-crosshair',
    eraser: 'cursor-crosshair',
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      aria-label="框选 SKU 变体区域"
      data-testid="sku-region-editor"
      className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[var(--radius-panel)] bg-[var(--card-bg)] outline-none"
    >
      <SkuRegionEditorToolbar
        tool={tool}
        onToolChange={setTool}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        canClear={shown.length > 0}
        onUndo={undo}
        onRedo={redo}
        onClear={() => {
          commit([]);
          setSelectedId(null);
        }}
        zoom={zoom}
        onZoomChange={setZoom}
      />

      <div
        ref={stageRef}
        className="absolute inset-0 flex touch-none items-center justify-center overflow-auto bg-[var(--card-bg)] p-0"
      >
        <span
          ref={frameRef}
          className={`relative m-auto block flex-none origin-center overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--card-bg)] leading-none transition-transform duration-[160ms] select-none motion-reduce:transition-none ${frameCursor[tool]}`}
          style={{ width: media?.width, height: media?.height, transform: `scale(${zoom})` }}
          onPointerDown={onFramePointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={cancelPointer}
        >
          <img
            src={url}
            alt={alt}
            draggable={false}
            className="pointer-events-none block size-full object-contain select-none"
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (naturalWidth > 0 && naturalHeight > 0) {
                setNatural({ width: naturalWidth, height: naturalHeight });
              }
            }}
          />
          <SkuRegionOverlay
            regions={shown}
            selectedId={selectedId}
            draftBox={draftBox}
            draft={draft}
            brushSize={brushSize}
            onRegionPointerDown={onRegionPointerDown}
            onHandlePointerDown={onHandlePointerDown}
            onRemoveRegion={removeRegion}
          />
        </span>
      </div>
    </div>
  );
}
