import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Sparkles,
  ChevronDown,
  CircleQuestionMark,
  Copy,
  Eye,
  EyeOff,
  Grid3X3,
  Layers,
  Lock,
  LayoutGrid,
  Minus,
  Plus,
  RotateCw,
  Trash2,
  LockOpen,
  WandSparkles,
  X,
} from 'lucide-react';
import { StudioDemos } from './StudioDemos';
import { CROP_RATIOS, HANDLE_CURSORS, ZOOM_LEVELS } from './constants';
import type { BackgroundCrop, DesignLayer } from './types';
import type { DesignEditor } from './hooks';
import { cropRectForRatio, filterCss } from './utils';

interface StageProps {
  theme: 'light' | 'dark';
  editor: DesignEditor;
  onQuickAiEditLayer: () => void;
  onQuickWatermarkFreeExport: () => void;
  onSubmitMask: (maskDataUrl: string) => void;
  aiBusy: boolean;
}

type PopoverId = '' | 'layers' | 'boards' | 'overview' | 'zoom' | 'help';

interface StageSession {
  kind: 'move' | 'resize' | 'rotate' | 'pan' | 'crop-move' | 'crop-se';
  dir: string;
  didMove: boolean;
  layerId: string;
  layerType: DesignLayer['type'];
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origFontSize: number;
  centerX: number;
  centerY: number;
  origScrollLeft?: number;
  origScrollTop?: number;
  origRect?: BackgroundCrop;
}

export function Stage({
  theme,
  editor,
  onQuickAiEditLayer,
  onQuickWatermarkFreeExport,
  onSubmitMask,
  aiBusy,
}: StageProps) {
  const {
    boards: artboards,
    activeBoardIndex,
    activeBoard,
    selectedLayerId,
    selectedLayer,
    setActiveBoardIndex: selectBoard,
    addNewBoard,
    duplicateBoard,
    deleteBoard,
    updateLayer,
    commitSnapshot,
    moveLayerOrder,
    duplicateLayer,
    deleteLayer,
    toggleLayerLocked,
    zoom,
    changeZoom,
    fitView,
    cropState,
    applyCrop,
    cancelCrop,
    maskMode,
    maskBrushSize,
    setMaskBrushSize,
    cancelMask,
    dropImageFiles,
    snapEnabled,
    setSnapEnabled,
    viewportRef,
    setSelectedLayerId,
  } = editor;

  const boardWidth = Number(activeBoard?.width) || 1242;
  const boardHeight = Number(activeBoard?.height) || 2208;
  const frameWidth = Math.max(100, Math.round(boardWidth * zoom));
  const frameHeight = Math.max(100, Math.round(boardHeight * zoom));
  const layers = Array.isArray(activeBoard?.layers) ? activeBoard.layers : [];
  const boardFilter = filterCss(activeBoard?.adjustments, activeBoard?.filterPreset);

  const [editingText, setEditingText] = useState('');
  const [snap, setSnap] = useState<{ v: number | null; h: number | null }>({ v: null, h: null });
  const [openPopover, setOpenPopover] = useState<PopoverId>('');
  const [cropRect, setCropRect] = useState<BackgroundCrop>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [cropRatio, setCropRatio] = useState('free');
  const [hasMask, setHasMask] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const sessionRef = useRef<StageSession | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const maskDrawingRef = useRef(false);
  const lastMaskPointRef = useRef<{ x: number; y: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!cropState.active) return;
    const crop = activeBoard?.backgroundCrop;
    if (crop && crop.w > 0 && crop.h > 0) setCropRect(crop);
    else setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    setCropRatio('free');
  }, [cropState.active, activeBoard?.id]);

  useEffect(() => {
    if (!maskMode.active) return;
    const canvas = maskCanvasRef.current;
    if (!canvas) return;
    canvas.width = Math.min(720, Math.max(240, Math.round(boardWidth / 2)));
    canvas.height = Math.round((canvas.width * boardHeight) / boardWidth);
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setHasMask(false);
  }, [maskMode.active, boardWidth, boardHeight]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const tag = String((event.target as HTMLElement | null)?.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && tag !== 'select' && event.code === 'Space') {
        setSpacePressed(true);
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const closePopover = useCallback(() => {
    setOpenPopover('');
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const setPopoverTrigger = useCallback(
    (id: PopoverId) =>
      (event: React.MouseEvent<HTMLButtonElement> | React.KeyboardEvent<HTMLButtonElement>) => {
        const current = event.currentTarget;
        if (event.type === 'keydown') {
          const key = (event as React.KeyboardEvent).key;
          if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
          event.preventDefault();
          event.stopPropagation();
        }
        triggerRef.current = current;
        if (event.type === 'keydown') setOpenPopover(id);
        else setOpenPopover((prev) => (prev === id ? '' : id));
      },
    [],
  );

  useEffect(() => {
    if (!openPopover) return;
    const inside = popoverRef.current;
    const first =
      inside?.querySelector<HTMLElement>('[aria-pressed="true"],[data-first-choice]') ||
      inside?.querySelector<HTMLElement>('button') ||
      inside;
    first?.focus({ preventScroll: true });
    const onOutside = (event: Event) => {
      if (inside?.contains(event.target as Node) || triggerRef.current?.contains(event.target as Node)) return;
      setOpenPopover('');
    };
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('focusin', onOutside, true);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('focusin', onOutside, true);
    };
  }, [openPopover]);

  const popoverProps = (id: PopoverId, label: string) => ({
    ref: popoverRef,
    id: `design-${id}`,
    role: 'dialog',
    'aria-label': label,
    tabIndex: -1,
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        closePopover();
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const items = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),[role="button"]'),
      );
      if (!items.length) return;
      event.preventDefault();
      const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
      const index = items.indexOf(event.target as HTMLElement);
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? items.length - 1
            : (index + delta + items.length) % items.length;
      items[next]?.focus();
    },
  });

  const startLayerPointer = (
    event: ReactPointerEvent<HTMLElement>,
    layer: DesignLayer,
    kind: 'move' | 'resize' | 'rotate',
    dir = '',
  ) => {
    if (spacePressed || layer.locked || maskMode.active || cropState.active || editingText === layer.id) return;
    event.stopPropagation();
    setSelectedLayerId(layer.id);
    const closest = (event.currentTarget as HTMLElement).closest<HTMLElement>(
      '[data-layer-box="1"], [data-selection-box="1"]',
    );
    const rect = closest?.getBoundingClientRect();
    sessionRef.current = {
      kind,
      dir,
      didMove: false,
      layerId: layer.id,
      layerType: layer.type,
      startX: event.clientX,
      startY: event.clientY,
      origX: Number(layer.x) || 0,
      origY: Number(layer.y) || 0,
      origW: Number(layer.width) || 100,
      origH: Number(layer.height) || 100,
      origFontSize: Number(layer.fontSize) || 48,
      centerX: rect ? rect.left + rect.width / 2 : event.clientX,
      centerY: rect ? rect.top + rect.height / 2 : event.clientY,
    };
  };

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const session = sessionRef.current;
      if (!session) return;
      if (session.kind === 'pan' && stageScrollRef.current) {
        stageScrollRef.current.scrollLeft = (session.origScrollLeft || 0) - (event.clientX - session.startX);
        stageScrollRef.current.scrollTop = (session.origScrollTop || 0) - (event.clientY - session.startY);
        return;
      }
      const dx = (event.clientX - session.startX) / zoom;
      const dy = (event.clientY - session.startY) / zoom;
      if (
        (session.kind === 'move' || session.kind === 'resize' || session.kind === 'rotate') &&
        !session.didMove
      ) {
        if (Math.abs(event.clientX - session.startX) < 1 && Math.abs(event.clientY - session.startY) < 1) return;
        session.didMove = true;
        commitSnapshot();
      }
      if (session.kind === 'move') {
        let x = Math.round(session.origX + dx);
        let y = Math.round(session.origY + dy);
        let guideV: number | null = null;
        let guideH: number | null = null;
        if (snapEnabled) {
          const threshold = 10 / Math.max(0.25, zoom);
          const centerBoardX = boardWidth / 2;
          const centerBoardY = boardHeight / 2;
          const centerX = x + session.origW / 2;
          const centerY = y + session.origH / 2;
          if (Math.abs(centerX - centerBoardX) < threshold) {
            x = Math.round(centerBoardX - session.origW / 2);
            guideV = centerBoardX;
          } else if (Math.abs(x) < threshold) {
            x = 0;
            guideV = 0;
          } else if (Math.abs(x + session.origW - boardWidth) < threshold) {
            x = boardWidth - session.origW;
            guideV = boardWidth;
          }
          if (Math.abs(centerY - centerBoardY) < threshold) {
            y = Math.round(centerBoardY - session.origH / 2);
            guideH = centerBoardY;
          } else if (Math.abs(y) < threshold) {
            y = 0;
            guideH = 0;
          } else if (Math.abs(y + session.origH - boardHeight) < threshold) {
            y = boardHeight - session.origH;
            guideH = boardHeight;
          }
        }
        setSnap({ v: guideV, h: guideH });
        updateLayer(session.layerId, { x, y }, { recordHistory: false });
      } else if (session.kind === 'resize') {
        let x = session.origX;
        let y = session.origY;
        let w = session.origW;
        let h = session.origH;
        const dir = session.dir;
        if (dir.includes('e')) w = Math.max(24, Math.round(session.origW + dx));
        if (dir.includes('s')) h = Math.max(24, Math.round(session.origH + dy));
        if (dir.includes('w')) {
          const next = Math.max(24, Math.round(session.origW - dx));
          x = Math.round(session.origX + (session.origW - next));
          w = next;
        }
        if (dir.includes('n')) {
          const next = Math.max(24, Math.round(session.origH - dy));
          y = Math.round(session.origY + (session.origH - next));
          h = next;
        }
        const patch: Partial<DesignLayer> = { x, y, width: w, height: h };
        if (session.layerType === 'text' && ['se', 'nw', 'ne', 'sw'].includes(dir)) {
          patch.fontSize = Math.max(12, Math.round(session.origFontSize * (w / Math.max(1, session.origW))));
        }
        updateLayer(session.layerId, patch, { recordHistory: false });
      } else if (session.kind === 'rotate') {
        let angle = Math.round((180 * Math.atan2(event.clientY - session.centerY, event.clientX - session.centerX)) / Math.PI - 90);
        while (angle <= -180) angle += 360;
        while (angle > 180) angle -= 360;
        if (event.shiftKey) angle = 15 * Math.round(angle / 15);
        updateLayer(session.layerId, { rotation: angle }, { recordHistory: false });
      } else if (session.kind === 'crop-move' && session.origRect) {
        const nx = (event.clientX - session.startX) / frameWidth;
        const ny = (event.clientY - session.startY) / frameHeight;
        const x = Math.max(0, Math.min(1 - session.origRect.w, session.origRect.x + nx));
        const y = Math.max(0, Math.min(1 - session.origRect.h, session.origRect.y + ny));
        setCropRect({ ...session.origRect, x, y });
      } else if (session.kind === 'crop-se' && session.origRect) {
        const nx = (event.clientX - session.startX) / frameWidth;
        const ny = (event.clientY - session.startY) / frameHeight;
        const w = Math.max(0.15, Math.min(1 - session.origRect.x, session.origRect.w + nx));
        const h = Math.max(0.15, Math.min(1 - session.origRect.y, session.origRect.h + ny));
        setCropRect({ ...session.origRect, w, h });
      }
    };
    const onUp = () => {
      if (sessionRef.current) {
        sessionRef.current = null;
        setSnap({ v: null, h: null });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [
    boardHeight,
    boardWidth,
    commitSnapshot,
    frameHeight,
    frameWidth,
    snapEnabled,
    updateLayer,
    zoom,
  ]);

  const maskPoint = useCallback((event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  }, []);

  const drawMask = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const canvas = maskCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = Math.max(6, Math.round(maskBrushSize * (canvas.width / Math.max(1, frameWidth))));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      setHasMask(true);
    },
    [frameWidth, maskBrushSize],
  );

  const buildMaskDataUrl = () => {
    const source = maskCanvasRef.current;
    if (!source || !hasMask) return '';
    const target = document.createElement('canvas');
    target.width = source.width;
    target.height = source.height;
    const ctx = target.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, target.width, target.height);
    const sourceData = source.getContext('2d')?.getImageData(0, 0, source.width, source.height);
    const targetData = ctx.getImageData(0, 0, target.width, target.height);
    if (sourceData) {
      for (let i = 0; i < sourceData.data.length; i += 4) {
        if (sourceData.data[i + 3] > 16) {
          targetData.data[i] = 255;
          targetData.data[i + 1] = 255;
          targetData.data[i + 2] = 255;
          targetData.data[i + 3] = 255;
        }
      }
      ctx.putImageData(targetData, 0, 0);
    }
    return target.toDataURL('image/png');
  };

  const showQuickBar = selectedLayer && !editingText && !maskMode.active && !cropState.active;

  return (
    <section
      className="designStudio_stageViewport"
      ref={viewportRef}
      onWheel={(event) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        changeZoom(Math.max(0.15, Math.min(2.5, Number((zoom + (event.deltaY > 0 ? -0.04 : 0.04)).toFixed(2)))));
      }}
      onClick={() => {
        if (!maskMode.active && !cropState.active) {
          setSelectedLayerId('');
          setEditingText('');
        }
        setOpenPopover('');
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const files = Array.from(event.dataTransfer?.files || []).filter((file) =>
          String(file.type || '').startsWith('image/'),
        );
        if (files.length) dropImageFiles(files);
      }}
    >
      <div
        ref={stageScrollRef}
        className="designStudio_stageScrollCanvas"
        style={{ cursor: spacePressed ? 'grab' : undefined }}
        onPointerDown={(event) => {
          if (!spacePressed || !stageScrollRef.current) return;
          event.preventDefault();
          sessionRef.current = {
            kind: 'pan',
            dir: '',
            didMove: false,
            layerId: '',
            layerType: 'text',
            startX: event.clientX,
            startY: event.clientY,
            origX: 0,
            origY: 0,
            origW: 0,
            origH: 0,
            origFontSize: 0,
            centerX: 0,
            centerY: 0,
            origScrollLeft: stageScrollRef.current.scrollLeft,
            origScrollTop: stageScrollRef.current.scrollTop,
          };
        }}
      >
        <div
          className="designStudio_artboardFrame"
          data-testid="design-artboard"
          style={{ width: frameWidth, height: frameHeight }}
          onClick={(event) => {
            event.stopPropagation();
            if (maskMode.active || cropState.active) return;
            const target = event.target as HTMLElement;
            if (target.closest('[data-layer-box="1"]')) return;
            if (target.closest('[data-testid="design-layer-quick-bar"]')) return;
            setSelectedLayerId('');
            setEditingText('');
          }}
        >
          <div className="designStudio_artboardChecker" style={{ pointerEvents: 'none' }} />
          <div
            className="designStudio_artboardFillLayer"
            style={{
              backgroundColor: activeBoard?.backgroundColor || '#ffffff',
              opacity: Math.max(0, Math.min(1, Number(activeBoard?.backgroundColorOpacity ?? 100) / 100)),
              pointerEvents: 'none',
            }}
          />
          {activeBoard?.backgroundImage ? (
            <div
              className="designStudio_artboardBgImageLayer"
              style={{
                opacity: Math.max(0, Math.min(1, Number(activeBoard?.backgroundImageOpacity ?? 100) / 100)),
                filter: boardFilter,
                transform: `scale(${activeBoard?.backgroundFlipX ? -1 : 1}, ${activeBoard?.backgroundFlipY ? -1 : 1})`,
                overflow: 'hidden',
                pointerEvents: 'none',
                ...(activeBoard?.backgroundCrop && activeBoard.backgroundCrop.w > 0 && activeBoard.backgroundCrop.h > 0
                  ? {}
                  : {
                      backgroundImage: `url("${activeBoard?.backgroundImage}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }),
              }}
            >
              {activeBoard?.backgroundCrop &&
              activeBoard.backgroundCrop.w > 0 &&
              activeBoard.backgroundCrop.h > 0 ? (
                <img
                  src={activeBoard.backgroundImage}
                  alt=""
                  draggable={false}
                  data-testid="design-cropped-bg-img"
                  style={{
                    position: 'absolute',
                    left: `${-(100 * (activeBoard.backgroundCrop.x / activeBoard.backgroundCrop.w))}%`,
                    top: `${-(100 * (activeBoard.backgroundCrop.y / activeBoard.backgroundCrop.h))}%`,
                    width: `${(1 / activeBoard.backgroundCrop.w) * 100}%`,
                    height: `${(1 / activeBoard.backgroundCrop.h) * 100}%`,
                    objectFit: 'fill',
                    maxWidth: 'none',
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
            </div>
          ) : null}
          <div
            className="designStudio_artboardLogicalPlane"
            style={{ width: boardWidth, height: boardHeight, transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          >
            {layers.map((layer) => {
              if (!layer || layer.visible === false) return null;
              const selected = layer.id === selectedLayerId;
              const editing = editingText === layer.id;
              const filter = filterCss(layer.adjustments, layer.filterPreset);
              return (
                <div
                  key={layer.id}
                  data-layer-box="1"
                  data-layer-id={layer.id}
                  data-layer-type={layer.type}
                  className={`designStudio_stageLayerBox ${selected ? 'designStudio_stageLayerSelected' : ''} ${
                    layer.locked ? 'designStudio_stageLayerLocked' : ''
                  }`}
                  style={{
                    left: layer.x,
                    top: layer.y,
                    width: layer.width,
                    height: layer.height,
                    opacity: layer.opacity ?? 1,
                    transform: `rotate(${layer.rotation || 0}deg) scale(${layer.flipX ? -1 : 1}, ${
                      layer.flipY ? -1 : 1
                    })`,
                    cursor: spacePressed ? 'grab' : layer.locked ? 'default' : editing ? 'text' : 'move',
                  }}
                  onPointerDown={(event) => startLayerPointer(event, layer, 'move')}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedLayerId(layer.id);
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    if (layer.type !== 'text' || layer.locked) return;
                    setSelectedLayerId(layer.id);
                    setEditingText(layer.id);
                  }}
                >
                  {layer.type === 'shape' ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        backgroundColor: layer.fill || 'transparent',
                        border:
                          layer.stroke && layer.strokeWidth > 0
                            ? `${layer.strokeWidth}px solid ${layer.stroke}`
                            : undefined,
                        borderRadius: layer.shapeKind === 'circle' ? '9999px' : `${layer.borderRadius || 0}px`,
                      }}
                    />
                  ) : null}
                  {layer.type === 'image' && layer.src ? (
                    <img
                      src={layer.src}
                      alt={layer.name || ''}
                      draggable={false}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: (layer.objectFit as React.CSSProperties['objectFit']) || 'contain',
                        borderRadius: `${layer.borderRadius || 0}px`,
                        filter,
                        pointerEvents: 'none',
                        userSelect: 'none',
                      }}
                    />
                  ) : null}
                  {layer.type === 'text' ? (
                    editing ? (
                      <textarea
                        autoFocus
                        value={layer.text}
                        onChange={(event) => updateLayer(layer.id, { text: event.target.value }, { recordHistory: false })}
                        onBlur={() => {
                          setEditingText('');
                          commitSnapshot();
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        className="designStudio_inlineTextEditor"
                        style={{
                          fontFamily: layer.fontFamily,
                          fontSize: `${layer.fontSize}px`,
                          fontWeight: layer.fontWeight,
                          fontStyle: layer.fontStyle,
                          textDecoration: layer.textDecoration,
                          color: layer.color,
                          backgroundColor:
                            layer.backgroundColor && layer.backgroundColor !== 'transparent'
                              ? layer.backgroundColor
                              : 'rgba(255,255,255,0.12)',
                          borderRadius: `${layer.borderRadius || 0}px`,
                          padding: `${layer.paddingY || 0}px ${layer.paddingX || 0}px`,
                          textAlign: layer.textAlign as React.CSSProperties['textAlign'],
                          writingMode: (layer.writingMode || 'horizontal-tb') as React.CSSProperties['writingMode'],
                          letterSpacing: `${layer.letterSpacing || 0}px`,
                          lineHeight: layer.lineHeight || 1.25,
                        }}
                      />
                    ) : (
                      <div
                        className="designStudio_stageTextContent"
                        style={{
                          fontFamily: layer.fontFamily,
                          fontSize: `${layer.fontSize}px`,
                          fontWeight: layer.fontWeight,
                          fontStyle: layer.fontStyle,
                          textDecoration: layer.textDecoration,
                          color: layer.color,
                          backgroundColor: layer.backgroundColor || 'transparent',
                          borderRadius: `${layer.borderRadius || 0}px`,
                          padding: `${layer.paddingY || 0}px ${layer.paddingX || 0}px`,
                          textAlign: layer.textAlign as React.CSSProperties['textAlign'],
                          writingMode: (layer.writingMode || 'horizontal-tb') as React.CSSProperties['writingMode'],
                          letterSpacing: `${layer.letterSpacing || 0}px`,
                          lineHeight: layer.lineHeight || 1.25,
                          justifyContent:
                            layer.writingMode === 'vertical-rl'
                              ? 'center'
                              : layer.textAlign === 'left'
                                ? 'flex-start'
                                : layer.textAlign === 'right'
                                  ? 'flex-end'
                                  : 'center',
                        }}
                      >
                        {layer.text}
                      </div>
                    )
                  ) : null}
                </div>
              );
            })}
            {showQuickBar && selectedLayer && selectedLayer.visible !== false ? (
              <div
                data-selection-box="1"
                style={{
                  position: 'absolute',
                  left: selectedLayer.x,
                  top: selectedLayer.y,
                  width: selectedLayer.width,
                  height: selectedLayer.height,
                  transform: `rotate(${selectedLayer.rotation || 0}deg)`,
                  transformOrigin: 'center center',
                  pointerEvents: 'none',
                  zIndex: 35,
                }}
              >
                <div
                  className="designStudio_selectionOverlay"
                  style={{ ['--inv-zoom' as string]: 1 / Math.max(0.15, zoom) }}
                >
                  {selectedLayer.locked ? (
                    <span className="designStudio_lockedBadge">已锁定</span>
                  ) : (
                    <>
                      {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((dir) => (
                        <span
                          key={dir}
                          className={`designStudio_resizeHandle designStudio_handle_${dir}`}
                          style={{ cursor: HANDLE_CURSORS[dir] }}
                          onPointerDown={(event) => startLayerPointer(event, selectedLayer, 'resize', dir)}
                        />
                      ))}
                      <button
                        type="button"
                        className="designStudio_rotateHandleBtn"
                        title="拖拽旋转（按住 Shift 15° 吸附）"
                        onPointerDown={(event) => startLayerPointer(event, selectedLayer, 'rotate')}
                      >
                        <RotateCw size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : null}
            {snap.v !== null ? <div className="designStudio_snapGuideVertical" style={{ left: snap.v }} /> : null}
            {snap.h !== null ? <div className="designStudio_snapGuideHorizontal" style={{ top: snap.h }} /> : null}
          </div>
          {showQuickBar && selectedLayer ? (
            <div
              className="designStudio_layerQuickBar"
              data-testid="design-layer-quick-bar"
              style={{
                left: `${Math.max(12, Math.min(frameWidth - 12, (selectedLayer.x + selectedLayer.width / 2) * zoom))}px`,
                top: `${
                  selectedLayer.y * zoom > 52
                    ? selectedLayer.y * zoom - 42
                    : Math.min(frameHeight - 42, (selectedLayer.y + selectedLayer.height) * zoom + 12)
                }px`,
              }}
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
            >
              {selectedLayer.type === 'text' ? (
                <button
                  type="button"
                  className="designStudio_quickBarTextBtn"
                  onClick={() => setEditingText(selectedLayer.id)}
                >
                  编辑文字
                </button>
              ) : selectedLayer.type === 'image' ? (
                <button type="button" className="designStudio_quickBarTextBtn" onClick={onQuickAiEditLayer}>
                  <WandSparkles size={12} />
                  <span>AI 改图</span>
                </button>
              ) : null}
              <button
                type="button"
                className="designStudio_quickBarIconBtn"
                title="上移一层"
                onClick={() => moveLayerOrder(selectedLayer.id, 'up')}
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="designStudio_quickBarIconBtn"
                title="下移一层"
                onClick={() => moveLayerOrder(selectedLayer.id, 'down')}
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="designStudio_quickBarIconBtn"
                title="复制图层"
                onClick={() => duplicateLayer(selectedLayer.id)}
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                className="designStudio_quickBarIconBtn"
                title={selectedLayer.locked ? '解锁' : '锁定'}
                onClick={() => toggleLayerLocked(selectedLayer.id)}
              >
                {selectedLayer.locked ? <Lock size={13} /> : <LockOpen size={13} />}
              </button>
              <button
                type="button"
                className="designStudio_quickBarIconBtn"
                title="删除图层"
                onClick={() => deleteLayer(selectedLayer.id)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ) : null}
          {cropState.active ? (
            <div className="designStudio_cropStageOverlay" onClick={(event) => event.stopPropagation()}>
              <div
                className="designStudio_cropBox"
                style={{
                  left: `${cropRect.x * 100}%`,
                  top: `${cropRect.y * 100}%`,
                  width: `${cropRect.w * 100}%`,
                  height: `${cropRect.h * 100}%`,
                }}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  sessionRef.current = {
                    kind: 'crop-move',
                    dir: '',
                    didMove: false,
                    layerId: '',
                    layerType: 'text',
                    startX: event.clientX,
                    startY: event.clientY,
                    origX: 0,
                    origY: 0,
                    origW: 0,
                    origH: 0,
                    origFontSize: 0,
                    centerX: 0,
                    centerY: 0,
                    origRect: cropRect,
                  };
                }}
              >
                <div className="designStudio_cropGridRuleH1" />
                <div className="designStudio_cropGridRuleH2" />
                <div className="designStudio_cropGridRuleV1" />
                <div className="designStudio_cropGridRuleV2" />
                <span
                  className="designStudio_cropCornerSe"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    sessionRef.current = {
                      kind: 'crop-se',
                      dir: '',
                      didMove: false,
                      layerId: '',
                      layerType: 'text',
                      startX: event.clientX,
                      startY: event.clientY,
                      origX: 0,
                      origY: 0,
                      origW: 0,
                      origH: 0,
                      origFontSize: 0,
                      centerX: 0,
                      centerY: 0,
                      origRect: cropRect,
                    };
                  }}
                />
              </div>
              <div className="designStudio_cropFloatingBar">
                {CROP_RATIOS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`designStudio_cropRatioChip ${cropRatio === item.id ? 'designStudio_cropRatioChipActive' : ''}`}
                    onClick={() => {
                      setCropRatio(item.id);
                      if (!item.ratio) return;
                      setCropRect(cropRectForRatio(boardWidth, boardHeight, item.ratio));
                    }}
                  >
                    {item.label}
                  </button>
                ))}
                <button type="button" className="designStudio_cropConfirmBtn" onClick={() => applyCrop(cropRect)}>
                  <Check size={13} />
                  <span>确认裁剪</span>
                </button>
                <button type="button" className="designStudio_cropCancelBtn" onClick={cancelCrop}>
                  <X size={13} />
                </button>
              </div>
            </div>
          ) : null}
          {maskMode.active ? (
            <div className="designStudio_maskOverlayWrap" onClick={(event) => event.stopPropagation()}>
              <canvas
                ref={maskCanvasRef}
                className="designStudio_maskCanvas"
                onPointerDown={(event) => {
                  const point = maskPoint(event);
                  if (!point) return;
                  maskDrawingRef.current = true;
                  lastMaskPointRef.current = point;
                  drawMask(point, { x: point.x + 0.5, y: point.y + 0.5 });
                }}
                onPointerMove={(event) => {
                  if (!maskDrawingRef.current) return;
                  const point = maskPoint(event);
                  if (!point || !lastMaskPointRef.current) return;
                  drawMask(lastMaskPointRef.current, point);
                  lastMaskPointRef.current = point;
                }}
                onPointerUp={() => {
                  maskDrawingRef.current = false;
                  lastMaskPointRef.current = null;
                }}
                onPointerLeave={() => {
                  maskDrawingRef.current = false;
                  lastMaskPointRef.current = null;
                }}
              />
              <div className="designStudio_maskFloatingBar">
                <span className="designStudio_maskBarLabel">
                  {maskMode.action === 'ai_erase' ? '涂抹要消除的区域' : '涂抹要 AI 修改的区域'}
                </span>
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={maskBrushSize}
                  onChange={(event) => setMaskBrushSize(Number(event.target.value))}
                  className="designStudio_maskBrushRange"
                  title={`画笔大小 ${maskBrushSize}px`}
                />
                <button
                  type="button"
                  className="designStudio_cropRatioChip"
                  onClick={() => {
                    const canvas = maskCanvasRef.current;
                    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
                    setHasMask(false);
                  }}
                >
                  清空
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  className="designStudio_cropConfirmBtn"
                  onClick={() => onSubmitMask(buildMaskDataUrl())}
                >
                  <Check size={13} />
                  <span>{aiBusy ? '处理中...' : '生成效果'}</span>
                </button>
                <button type="button" className="designStudio_cropCancelBtn" onClick={cancelMask}>
                  <X size={13} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {openPopover === 'overview' ? (
        <div className="designStudio_overviewModalBackdrop" onClick={closePopover}>
          <div
            {...popoverProps('overview', '全部画板')}
            className="designStudio_overviewModalCard"
            data-testid="design-board-overview"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="designStudio_overviewHeader">
              <span>全部画板总览 ({artboards.length})</span>
              <div className="designStudio_overviewHeaderBtns">
                <button
                  type="button"
                  className="designStudio_primaryMiniBtn"
                  onClick={() => {
                    addNewBoard();
                    closePopover();
                  }}
                >
                  <Plus size={12} />
                  <span>新增画板</span>
                </button>
                <button
                  type="button"
                  className="designStudio_tinyIconBtn"
                  aria-label="关闭画板总览"
                  onClick={closePopover}
                >
                  <X size={15} />
                </button>
              </div>
            </div>
            <div className="designStudio_overviewGrid">
              {artboards.map((board, index) => (
                <div
                  key={`ov-${board.id}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={index === activeBoardIndex}
                  className={`designStudio_overviewTile ${
                    index === activeBoardIndex ? 'designStudio_overviewTileActive' : ''
                  }`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  }}
                  onClick={() => {
                    selectBoard(index);
                    closePopover();
                  }}
                >
                  <div
                    className="designStudio_overviewThumb"
                    style={{
                      backgroundColor: board.backgroundColor || '#ffffff',
                      backgroundImage: board.backgroundImage ? `url("${board.backgroundImage}")` : undefined,
                    }}
                  >
                    <span className="designStudio_overviewIndexPill">#{index + 1}</span>
                  </div>
                  <div className="designStudio_overviewMetaRow">
                    <span className="designStudio_overviewName">{board.name}</span>
                    <span className="designStudio_boardDimsMini">
                      {board.width}×{board.height}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <div
        className="designStudio_stageBottomBar"
        data-testid="design-stage-bottom-bar"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="designStudio_stageBottomGroup">
          <div className="designStudio_bottomCapsuleGroup">
            <div className="designStudio_popoverAnchor">
              <button
                type="button"
                className={`designStudio_capsuleSegmentBtn ${
                  openPopover === 'layers' ? 'designStudio_capsuleSegmentBtnActive' : ''
                }`}
                {...{
                  'aria-expanded': openPopover === 'layers',
                  'aria-controls': openPopover === 'layers' ? 'design-layers' : undefined,
                  'aria-haspopup': 'dialog',
                }}
                onClick={setPopoverTrigger('layers')}
                onKeyDown={setPopoverTrigger('layers')}
                title={`图层面板 (${layers.length})`}
              >
                <Layers size={15} />
              </button>
              {openPopover === 'layers' ? (
                <div {...popoverProps('layers', '图层面板')} className="designStudio_layersPopover">
                  <div className="designStudio_popoverHeader">
                    <span>图层列表 ({layers.length})</span>
                    <span className="designStudio_popoverSub">自顶向下叠放</span>
                  </div>
                  <div className="designStudio_layersListScroll">
                    {[...layers].reverse().map((layer) => {
                      const active = layer.id === selectedLayerId;
                      return (
                        <div
                          key={`lp-${layer.id}`}
                          className={`designStudio_layerListRow ${
                            active ? 'designStudio_layerListRowActive' : ''
                          }`}
                          onClick={() => setSelectedLayerId(layer.id)}
                        >
                          <button
                            type="button"
                            className="designStudio_tinyIconBtn"
                            title={layer.visible === false ? '显示图层' : '隐藏图层'}
                            onClick={(event) => {
                              event.stopPropagation();
                              updateLayer(layer.id, { visible: layer.visible === false });
                            }}
                          >
                            {layer.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                          <button
                            type="button"
                            className="designStudio_layerListName"
                            aria-pressed={active}
                            data-first-choice=""
                            style={{
                              textAlign: 'left',
                              border: 0,
                              padding: 0,
                              background: 'transparent',
                              color: 'inherit',
                              cursor: 'pointer',
                            }}
                          >
                            {layer.name || layer.text || '图层'}
                          </button>
                          <div className="designStudio_layerListActions">
                            <button
                              type="button"
                              className="designStudio_tinyIconBtn"
                              title="上移一层"
                              onClick={(event) => {
                                event.stopPropagation();
                                moveLayerOrder(layer.id, 'up');
                              }}
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              className="designStudio_tinyIconBtn"
                              title="下移一层"
                              onClick={(event) => {
                                event.stopPropagation();
                                moveLayerOrder(layer.id, 'down');
                              }}
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              className="designStudio_tinyIconBtn"
                              title={layer.locked ? '解锁' : '锁定'}
                              onClick={(event) => {
                                event.stopPropagation();
                                updateLayer(layer.id, { locked: !layer.locked });
                              }}
                            >
                              {layer.locked ? <Lock size={12} /> : <LockOpen size={12} />}
                            </button>
                            <button
                              type="button"
                              className="designStudio_tinyIconBtn"
                              title="复制"
                              onClick={(event) => {
                                event.stopPropagation();
                                duplicateLayer(layer.id);
                              }}
                            >
                              <Copy size={12} />
                            </button>
                            <button
                              type="button"
                              className="designStudio_tinyIconBtn"
                              title="删除"
                              onClick={(event) => {
                                event.stopPropagation();
                                deleteLayer(layer.id);
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className={`designStudio_capsuleSegmentBtn ${
                openPopover === 'overview' ? 'designStudio_capsuleSegmentBtnActive' : ''
              }`}
              title="多画板网格总览"
              {...{
                'aria-expanded': openPopover === 'overview',
                'aria-controls': openPopover === 'overview' ? 'design-overview' : undefined,
                'aria-haspopup': 'dialog',
              }}
              onClick={setPopoverTrigger('overview')}
              onKeyDown={setPopoverTrigger('overview')}
            >
              <LayoutGrid size={15} />
            </button>
            <div className="designStudio_popoverAnchor">
              <button
                type="button"
                className={`designStudio_capsuleTextBtn ${
                  openPopover === 'boards' ? 'designStudio_capsuleSegmentBtnActive' : ''
                }`}
                {...{
                  'aria-expanded': openPopover === 'boards',
                  'aria-controls': openPopover === 'boards' ? 'design-boards' : undefined,
                  'aria-haspopup': 'dialog',
                }}
                onClick={setPopoverTrigger('boards')}
                onKeyDown={setPopoverTrigger('boards')}
              >
                <span>
                  画板 {activeBoardIndex + 1}/{artboards.length}
                </span>
                <ChevronDown size={13} />
              </button>
              {openPopover === 'boards' ? (
                <div {...popoverProps('boards', '选择画板')} className="designStudio_boardsPopover">
                  {artboards.map((board, index) => (
                    <div key={board.id} className="designStudio_boardListRow">
                      <button
                        type="button"
                        aria-pressed={index === activeBoardIndex}
                        className={`designStudio_boardSelectBtn ${
                          index === activeBoardIndex ? 'designStudio_boardSelectBtnActive' : ''
                        }`}
                        onClick={() => {
                          selectBoard(index);
                          closePopover();
                        }}
                      >
                        <span>
                          {index + 1}. {board.name}
                        </span>
                        <span className="designStudio_boardDimsMini">
                          {board.width}×{board.height}
                        </span>
                      </button>
                      {artboards.length > 1 ? (
                        <button
                          type="button"
                          className="designStudio_tinyIconBtn"
                          aria-label={`删除画板 ${index + 1}`}
                          onClick={() => deleteBoard(index)}
                        >
                          <Trash2 size={12} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <div className="designStudio_boardPopoverFooter">
                    <button
                      type="button"
                      className="designStudio_secondaryMiniBtn"
                      onClick={() => {
                        duplicateBoard();
                        closePopover();
                      }}
                    >
                      <Copy size={12} />
                      <span>复制当前</span>
                    </button>
                    <button
                      type="button"
                      className="designStudio_primaryMiniBtn"
                      onClick={() => {
                        addNewBoard();
                        closePopover();
                      }}
                    >
                      <Plus size={12} />
                      <span>新增画板</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
            <span className="designStudio_capsuleDivider" />
            <button
              type="button"
              className={`designStudio_capsuleSegmentBtn ${
                snapEnabled ? 'designStudio_capsuleSegmentBtnActive' : ''
              }`}
              onClick={() => setSnapEnabled((value) => !value)}
              title="智能居中对齐辅助线"
            >
              <Grid3X3 size={14} />
            </button>
          </div>
          <button
            type="button"
            className="designStudio_watermarkFreePill"
            onClick={onQuickWatermarkFreeExport}
            title="当前版本无官方水印，点击立即导出高清 PNG"
          >
            <Sparkles size={13} />
            <span>无水印高清导出</span>
          </button>
        </div>
        <div className="designStudio_stageBottomGroup">
          <div className="designStudio_bottomCapsuleGroup">
            <div className="designStudio_popoverAnchor">
              <button
                type="button"
                className="designStudio_capsuleTextBtn"
                {...{
                  'aria-expanded': openPopover === 'zoom',
                  'aria-controls': openPopover === 'zoom' ? 'design-zoom' : undefined,
                  'aria-haspopup': 'dialog',
                }}
                onClick={setPopoverTrigger('zoom')}
                onKeyDown={setPopoverTrigger('zoom')}
              >
                <span>{Math.round(zoom * 100)}%</span>
                <ChevronDown size={13} />
              </button>
              {openPopover === 'zoom' ? (
                <div {...popoverProps('zoom', '缩放比例')} className="designStudio_zoomPopover">
                  <div className="designStudio_zoomStepRow">
                    <button
                      type="button"
                      aria-label="缩小"
                      className="designStudio_tinyIconBtn"
                      onClick={() => changeZoom(Math.max(0.15, Number((zoom - 0.1).toFixed(2))))}
                    >
                      <Minus size={13} />
                    </button>
                    <span>{Math.round(zoom * 100)}%</span>
                    <button
                      type="button"
                      aria-label="放大"
                      className="designStudio_tinyIconBtn"
                      onClick={() => changeZoom(Math.min(2.5, Number((zoom + 0.1).toFixed(2))))}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="designStudio_floatingMenuItem"
                    onClick={() => {
                      fitView();
                      closePopover();
                    }}
                  >
                    适应屏幕画幅
                  </button>
                  {ZOOM_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`designStudio_floatingMenuItem ${
                        Math.abs(zoom - level) < 0.02 ? 'designStudio_floatingMenuItemActive' : ''
                      }`}
                      onClick={() => {
                        changeZoom(level);
                        closePopover();
                      }}
                    >
                      {Math.round(level * 100)}%
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <span className="designStudio_capsuleDivider" />
            <StudioDemos theme={theme} />
            <div className="designStudio_popoverAnchor">
              <button
                type="button"
                className="designStudio_capsuleSegmentBtn"
                {...{
                  'aria-expanded': openPopover === 'help',
                  'aria-controls': openPopover === 'help' ? 'design-help' : undefined,
                  'aria-haspopup': 'dialog',
                }}
                onClick={setPopoverTrigger('help')}
                onKeyDown={setPopoverTrigger('help')}
                title="快捷键与操作指南"
              >
                <CircleQuestionMark size={15} />
              </button>
              {openPopover === 'help' ? (
                <div {...popoverProps('help', '快捷操作')} className="designStudio_helpPopover">
                  <div className="designStudio_popoverHeader">快捷操作</div>
                  {[
                    ['双击文字层', '直接画布改字'],
                    ['滚轮缩放画布', '⌘/Ctrl + 滚轮'],
                    ['平移画布', '空格 + 拖拽'],
                    ['撤销 / 重做', '⌘Z / ⌘⇧Z'],
                    ['复制图层', '⌘D / 悬浮条'],
                    ['方向键微调', '↑ ↓ ← → (1px)'],
                    ['删除选中层', 'Delete / Backspace'],
                  ].map(([label, key]) => (
                    <div key={label} className="designStudio_helpItem">
                      <span>{label}</span>
                      <code>{key}</code>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
