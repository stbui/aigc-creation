import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BackgroundPreset,
  CropState,
  DesignBoard,
  DesignTemplate,
  LayerPatch,
  MaskMode,
  SavedDraft,
  ShapePreset,
  TextPreset,
  ToastState,
  VectorAsset,
} from './types';
import { TEMPLATES } from './data';
import {
  blankBoard,
  boardFromTemplate,
  chooseFileAsDataUrl,
  cloneBoard,
  imageSize,
  layerFromShape,
  normalizeLayer,
  uid,
} from './utils';
import type { DesignToolId } from './constants';

interface Snapshot {
  artboards: DesignBoard[];
  activeBoardIndex: number;
}

interface UpdateOptions {
  recordHistory?: boolean;
}

const ACTIVE_KEY = ['aifantas', 'design', 'studio', 'active', 'v1'].join('_');
const DRAFTS_KEY = ['aifantas', 'design', 'studio', 'drafts', 'v1'].join('_');
const INITIAL_TITLE = '12.10 世界人权日 · 商业海报';

export function useDesignEditor(userId?: string) {
  const storageKey = `${userId ? 'user:' : 'guest'}`;
  const storage = useMemo<Storage | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return userId ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  }, [userId]);

  const [projectTitle, setProjectTitle] = useState(INITIAL_TITLE);
  const [boards, setBoards] = useState<DesignBoard[]>(() => [boardFromTemplate(TEMPLATES[0])]);
  const [activeBoardIndex, setActiveBoardIndex] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState('');
  const [activeTool, setActiveTool] = useState<DesignToolId>('templates');
  const [collapsed, setCollapsed] = useState(false);
  const [autosave, setAutosave] = useState('已本地保存');
  const [hydrated, setHydrated] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>([]);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const [copiedStyle, setCopiedStyle] = useState<Partial<DesignBoard> | null>(null);
  const [cropState, setCropState] = useState<CropState>({ active: false });
  const [maskMode, setMaskMode] = useState<MaskMode>({ active: false, action: 'ai_erase', prompt: '' });
  const [maskBrushSize, setMaskBrushSize] = useState(32);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [zoom, setZoom] = useState(0.26);
  const [mobilePanel, setMobilePanel] = useState('');
  const toastTimer = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const userZoomedRef = useRef(false);

  const boardsRef = useRef(boards);
  const activeIndexRef = useRef(activeBoardIndex);
  const selectedRef = useRef(selectedLayerId);
  boardsRef.current = boards;
  activeIndexRef.current = activeBoardIndex;
  selectedRef.current = selectedLayerId;

  const activeBoard = boards[activeBoardIndex] || boards[0];
  const selectedLayer = useMemo(
    () => (activeBoard?.layers || []).find((layer) => layer.id === selectedLayerId) || null,
    [activeBoard, selectedLayerId],
  );

  const showToast = useCallback((message: string, extra?: Partial<ToastState>) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, ...extra });
    toastTimer.current = window.setTimeout(
      () => setToast(null),
      extra?.needsLogin || extra?.needsCredits ? 7000 : 3800,
    );
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const snapshot = useCallback(
    (): Snapshot => ({
      artboards: boardsRef.current,
      activeBoardIndex: activeIndexRef.current,
    }),
    [],
  );

  const pushHistory = useCallback((snapshotValue?: Snapshot) => {
    const value = snapshotValue || snapshot();
    setHistory((prev) => [...prev.slice(-24), value]);
    setFuture([]);
  }, [snapshot]);

  const commitSnapshot = useCallback(() => {
    pushHistory();
  }, [pushHistory]);

  const setBoardsAndRef = useCallback((next: DesignBoard[]) => {
    boardsRef.current = next;
    setBoards(next);
  }, []);

  const updateBoard = useCallback(
    (updater: (board: DesignBoard) => DesignBoard, opts: UpdateOptions = {}) => {
      const record = opts.recordHistory !== false;
      if (record) pushHistory();
      const next = boardsRef.current.map((board, index) =>
        index === activeIndexRef.current ? updater(board) : board,
      );
      setBoardsAndRef(next);
    },
    [pushHistory, setBoardsAndRef],
  );

  const updateArtboard = useCallback(
    (patch: Partial<DesignBoard>) => {
      updateBoard((board) => ({ ...board, ...patch }));
    },
    [updateBoard],
  );

  const updateLayer = useCallback(
    (id: string, patch: LayerPatch, opts: UpdateOptions = {}) => {
      updateBoard(
        (board) => ({
          ...board,
          layers: (board.layers || []).map((layer) =>
            layer.id === id ? { ...layer, ...patch } : layer,
          ),
        }),
        opts,
      );
    },
    [updateBoard],
  );

  const undo = useCallback(() => {
    if (!history.length) return;
    const target = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setFuture((prev) => [snapshot(), ...prev].slice(0, 24));
    setBoardsAndRef(target.artboards);
    activeIndexRef.current = target.activeBoardIndex;
    setActiveBoardIndex(target.activeBoardIndex);
    activeIndexRef.current = target.activeBoardIndex;
    setSelectedLayerId('');
  }, [history, snapshot, setBoardsAndRef]);

  const redo = useCallback(() => {
    if (!future.length) return;
    const target = future[0];
    setFuture(future.slice(1));
    setHistory((prev) => [...prev.slice(-24), snapshot()]);
    setBoardsAndRef(target.artboards);
    activeIndexRef.current = target.activeBoardIndex;
    setActiveBoardIndex(target.activeBoardIndex);
    setSelectedLayerId('');
  }, [future, snapshot, setBoardsAndRef]);

  const activeBoardRef = useRef(activeBoard);
  activeBoardRef.current = activeBoard;

  const fitZoom = useCallback((board?: DesignBoard) => {
    const viewport = viewportRef.current;
    const targetBoard = board || activeBoardRef.current;
    if (!viewport || !targetBoard) return 0.27;
    const availableW = Math.max(240, viewport.clientWidth - 72);
    const availableH = Math.max(220, viewport.clientHeight - 84);
    const value = Math.max(
      0.15,
      Math.min(
        1.5,
        Number(
          Math.min(availableW / (targetBoard.width || 1242), availableH / (targetBoard.height || 2208), 1).toFixed(2),
        ),
      ),
    );
    return value;
  }, []);

  const applyFitZoom = useCallback(
    (board?: DesignBoard) => {
      setZoom(fitZoom(board));
    },
    [fitZoom],
  );

  const changeZoom = useCallback((value: number) => {
    userZoomedRef.current = true;
    setZoom(value);
  }, []);

  const fitView = useCallback(() => {
    userZoomedRef.current = false;
    setZoom(fitZoom());
  }, [fitZoom]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onResize = () => {
      if (!userZoomedRef.current) setZoom(fitZoom());
    };
    onResize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(onResize);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [fitZoom, activeBoard?.id, activeBoard?.width, activeBoard?.height]);

  useEffect(() => {
    if (!storage) {
      setHydrated(true);
      return;
    }
    try {
      const raw = storage.getItem(`${ACTIVE_KEY}:${storageKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          artboards?: DesignBoard[];
          activeBoardIndex?: number;
          projectTitle?: string;
        };
        if (Array.isArray(parsed.artboards) && parsed.artboards.length) {
          boardsRef.current = parsed.artboards;
          setBoards(parsed.artboards);
          const index = Math.max(
            0,
            Math.min(parsed.artboards.length - 1, Number(parsed.activeBoardIndex) || 0),
          );
          activeIndexRef.current = index;
          setActiveBoardIndex(index);
          if (parsed.projectTitle) setProjectTitle(String(parsed.projectTitle));
        }
      }
      const draftRaw = storage.getItem(`${DRAFTS_KEY}:${storageKey}`);
      if (draftRaw) {
        const parsedDrafts = JSON.parse(draftRaw);
        if (Array.isArray(parsedDrafts)) setSavedDrafts(parsedDrafts);
      }
    } catch {
      setAutosave('本地读取失败，未覆盖原稿');
    }
    setHydrated(true);
  }, [storage, storageKey]);

  useEffect(() => {
    if (!hydrated || !storage) return;
    try {
      storage.setItem(
        `${ACTIVE_KEY}:${storageKey}`,
        JSON.stringify({ projectTitle, artboards: boards, activeBoardIndex }),
      );
      setAutosave(userId ? '已自动保存到本机' : '仅保存在本标签页');
    } catch {
      setAutosave('仅内存态');
    }
  }, [projectTitle, boards, activeBoardIndex, hydrated, storage, storageKey, userId]);

  const selectTemplate = useCallback(
    (template: DesignTemplate) => {
      const next = boardFromTemplate(template);
      updateBoard(() => next);
      setProjectTitle(template.title);
      setSelectedLayerId('');
      userZoomedRef.current = false;
      setZoom(fitZoom(next));
      setActiveTool('templates');
      showToast(`已切换模板：${template.title}`);
    },
    [fitZoom, showToast, updateBoard],
  );

  const addTextPreset = useCallback(
    (preset: TextPreset) => {
      const board = activeBoardRef.current;
      const layer = normalizeLayer(
        {
          type: 'text',
          name: preset.label,
          ...preset.patch,
          x: Math.round(0.16 * (board.width || 1242)),
          y: Math.round(0.36 * (board.height || 2208)),
          width: Math.round(0.68 * (board.width || 1242)),
          height: preset.patch.writingMode === 'vertical-rl' ? 540 : 140,
        },
        (board.layers || []).length,
      );
      updateBoard((current) => ({ ...current, layers: [...(current.layers || []), layer] }));
      setSelectedLayerId(layer.id);
    },
    [updateBoard],
  );

  const addShapeLayer = useCallback(
    (preset: ShapePreset) => {
      const board = activeBoardRef.current;
      const layer = layerFromShape(preset, board.width || 1242, board.height || 2208);
      updateBoard((current) => ({ ...current, layers: [...(current.layers || []), layer] }));
      setSelectedLayerId(layer.id);
    },
    [updateBoard],
  );

  const addImageLayer = useCallback(
    async (src: string, name = '图片图层', width?: number, height?: number) => {
      if (!src) return;
      const size = await imageSize(src, width, height);
      const board = activeBoardRef.current;
      const bw = board.width || 1242;
      const bh = board.height || 2208;
      const baseWidth = Math.round(0.65 * bw);
      const w = Math.min(baseWidth, Math.max(160, size.width));
      const h = Math.round(w / (size.width / Math.max(1, size.height)));
      const layer = normalizeLayer(
        {
          type: 'image',
          name,
          src,
          x: Math.round((bw - w) / 2),
          y: Math.round((bh - h) / 2),
          width: w,
          height: h,
        },
        (board.layers || []).length,
      );
      updateBoard((current) => ({ ...current, layers: [...(current.layers || []), layer] }));
      setSelectedLayerId(layer.id);
    },
    [updateBoard],
  );

  const addAssetElement = useCallback(
    (asset: VectorAsset & { src: string }) => {
      void addImageLayer(asset.src, asset.label, asset.width, asset.height);
    },
    [addImageLayer],
  );

  const uploadBackgroundImage = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await chooseFileAsDataUrl(file);
        updateBoard((board) => ({
          ...board,
          backgroundImage: dataUrl,
          backgroundImageOpacity: 100,
          backgroundCrop: null,
        }));
        showToast('已更新画板背景图');
      } catch {
        showToast('背景图读取失败，请重试');
      }
    },
    [showToast, updateBoard],
  );

  const applyBackgroundPreset = useCallback(
    (preset: BackgroundPreset) => {
      updateBoard((board) => ({
        ...board,
        backgroundColor: preset.color,
        backgroundImage: preset.imageUrl || '',
        backgroundImageOpacity: 100,
        backgroundCrop: null,
      }));
    },
    [updateBoard],
  );

  const addBlankBoard = useCallback(() => {
    const board = blankBoard(
      activeBoardRef.current.width,
      activeBoardRef.current.height,
      `画板 ${boardsRef.current.length + 1}`,
    );
    updateBoard(() => board);
    setSelectedLayerId('');
  }, [updateBoard]);

  const addNewBoard = useCallback(() => {
    pushHistory();
    const board = blankBoard(
      activeBoardRef.current.width,
      activeBoardRef.current.height,
      `画板 ${boardsRef.current.length + 1}`,
    );
    const next = [...boardsRef.current, board];
    setBoardsAndRef(next);
    activeIndexRef.current = next.length - 1;
    setActiveBoardIndex(next.length - 1);
    setSelectedLayerId('');
  }, [pushHistory, setBoardsAndRef]);

  const duplicateBoard = useCallback(() => {
    pushHistory();
    const copy = cloneBoard(activeBoardRef.current);
    const next = [...boardsRef.current, copy];
    setBoardsAndRef(next);
    activeIndexRef.current = next.length - 1;
    setActiveBoardIndex(next.length - 1);
    setSelectedLayerId('');
  }, [pushHistory, setBoardsAndRef]);

  const selectBoard = useCallback((index: number) => {
    const safe = Math.max(0, Math.min(boardsRef.current.length - 1, index));
    activeIndexRef.current = safe;
    setActiveBoardIndex(safe);
    setSelectedLayerId('');
  }, []);

  const deleteBoard = useCallback(
    (index: number) => {
      if (boardsRef.current.length <= 1) return;
      pushHistory();
      const next = boardsRef.current.filter((_, i) => i !== index);
      setBoardsAndRef(next);
      const current = activeIndexRef.current;
      const safe = Math.max(0, Math.min(next.length - 1, current >= index ? current - 1 : current));
      activeIndexRef.current = safe;
      setActiveBoardIndex(safe);
      setSelectedLayerId('');
    },
    [pushHistory, setBoardsAndRef],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const board = activeBoardRef.current;
      const source = (board.layers || []).find((layer) => layer.id === id);
      if (!source) return;
      const layer = normalizeLayer(
        { ...source, id: uid(source.type), name: `${source.name || '图层'} 副本`, x: source.x + 36, y: source.y + 36 },
        (board.layers || []).length,
      );
      updateBoard((current) => ({ ...current, layers: [...(current.layers || []), layer] }));
      setSelectedLayerId(layer.id);
    },
    [updateBoard],
  );

  const deleteLayer = useCallback(
    (id: string) => {
      updateBoard((board) => ({
        ...board,
        layers: (board.layers || []).filter((layer) => layer.id !== id),
      }));
      setSelectedLayerId((prev) => (prev === id ? '' : prev));
    },
    [updateBoard],
  );

  const moveLayerOrder = useCallback(
    (id: string, direction: 'up' | 'down') => {
      updateBoard((board) => {
        const layers = [...(board.layers || [])];
        const index = layers.findIndex((layer) => layer.id === id);
        if (index < 0) return board;
        const target = direction === 'up' ? index + 1 : index - 1;
        if (target < 0 || target >= layers.length) return board;
        [layers[index], layers[target]] = [layers[target], layers[index]];
        return { ...board, layers };
      });
    },
    [updateBoard],
  );

  const toggleLayerLocked = useCallback(
    (id: string) => {
      const layer = (activeBoardRef.current.layers || []).find((item) => item.id === id);
      if (!layer) return;
      updateLayer(id, { locked: !layer.locked });
    },
    [updateLayer],
  );

  const saveDraft = useCallback(() => {
    if (!storage) return;
    const draft: SavedDraft = {
      id: uid('draft'),
      title: projectTitle || activeBoardRef.current.name,
      width: activeBoardRef.current.width,
      height: activeBoardRef.current.height,
      updatedAt: Date.now(),
      artboards: boardsRef.current,
    };
    const next = [draft, ...savedDrafts.slice(0, 14)];
    setSavedDrafts(next);
    try {
      storage.setItem(`${DRAFTS_KEY}:${storageKey}`, JSON.stringify(next));
      showToast(userId ? '已保存到本地工程列表' : '工程仅保存在本标签页');
    } catch {
      showToast('保存失败，工程仅保留在当前页面。');
    }
  }, [projectTitle, savedDrafts, showToast, storage, storageKey, userId]);

  const loadDraft = useCallback(
    (draft: SavedDraft) => {
      if (!Array.isArray(draft.artboards) || !draft.artboards.length) return;
      pushHistory();
      setBoardsAndRef(draft.artboards);
      activeIndexRef.current = 0;
      setActiveBoardIndex(0);
      setProjectTitle(draft.title);
      setSelectedLayerId('');
      showToast(`已载入工程：${draft.title}`);
    },
    [pushHistory, setBoardsAndRef, showToast],
  );

  const deleteDraft = useCallback(
    (id: string) => {
      const next = savedDrafts.filter((draft) => draft.id !== id);
      setSavedDrafts(next);
      try {
        storage?.setItem(`${DRAFTS_KEY}:${storageKey}`, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [savedDrafts, storage, storageKey],
  );

  const resetBoard = useCallback(() => {
    const template = TEMPLATES.find((item) => item.id === activeBoardRef.current.templateId) || TEMPLATES[0];
    const next = boardFromTemplate(template);
    updateBoard(() => next);
    setSelectedLayerId('');
    showToast('画板已重置');
  }, [showToast, updateBoard]);

  const copyOrApplyBoardStyle = useCallback(() => {
    if (copiedStyle) {
      updateBoard((board) => ({ ...board, ...copiedStyle }));
      setCopiedStyle(null);
      showToast('已将格式刷样式应用到当前画板');
      return;
    }
    setCopiedStyle({
      backgroundColor: activeBoardRef.current.backgroundColor,
      backgroundColorOpacity: activeBoardRef.current.backgroundColorOpacity,
      backgroundImageOpacity: activeBoardRef.current.backgroundImageOpacity,
      filterPreset: activeBoardRef.current.filterPreset,
      adjustments: activeBoardRef.current.adjustments,
    });
    showToast('格式刷已吸取当前画板调色与透明样式，切换到其他画板再点击即可应用');
  }, [copiedStyle, showToast, updateBoard]);

  const resizeBoard = useCallback(
    (width: number, height: number, sync: boolean) => {
      const nextW = Math.max(100, Math.round(width));
      const nextH = Math.max(100, Math.round(height));
      updateBoard((board) => {
        const sx = nextW / Math.max(1, board.width);
        const sy = nextH / Math.max(1, board.height);
        const avg = (sx + sy) / 2;
        return {
          ...board,
          width: nextW,
          height: nextH,
          layers: sync
            ? (board.layers || []).map((layer) => ({
                ...layer,
                x: Math.round(layer.x * sx),
                y: Math.round(layer.y * sy),
                width: Math.max(20, Math.round(layer.width * sx)),
                height: Math.max(20, Math.round(layer.height * sy)),
                fontSize:
                  layer.type === 'text'
                    ? Math.max(12, Math.round((layer.fontSize || 36) * avg))
                    : layer.fontSize,
              }))
            : board.layers,
        };
      });
      userZoomedRef.current = false;
      setZoom(fitZoom({ ...activeBoardRef.current, width: nextW, height: nextH }));
      showToast(`尺寸已调整为 ${nextW} × ${nextH} px`);
    },
    [fitZoom, showToast, updateBoard],
  );

  const flipBackground = useCallback(() => {
    updateBoard((board) => ({ ...board, backgroundFlipX: !board.backgroundFlipX }));
  }, [updateBoard]);

  const removeBackgroundImage = useCallback(() => {
    updateBoard((board) => ({
      ...board,
      backgroundImage: '',
      backgroundCrop: null,
      backgroundColorOpacity: board.backgroundColorOpacity > 0 ? board.backgroundColorOpacity : 100,
    }));
  }, [updateBoard]);

  const applyCrop = useCallback(
    (rect: { x: number; y: number; w: number; h: number }) => {
      updateBoard((board) => ({ ...board, backgroundCrop: { ...rect } }));
      setCropState({ active: false });
      showToast('背景裁剪已应用');
    },
    [showToast, updateBoard],
  );

  const cancelCrop = useCallback(() => setCropState({ active: false }), []);
  const startCrop = useCallback(() => {
    setMobilePanel('');
    setCropState({ active: true });
  }, []);

  const startBrushMask = useCallback((action: 'ai_erase' | 'ai_edit', prompt: string) => {
    setMobilePanel('');
    setMaskMode({ active: true, action, prompt });
  }, []);
  const cancelMask = useCallback(() => {
    setMaskMode({ active: false, action: 'ai_erase', prompt: '' });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (meta && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        if (selectedRef.current) duplicateLayer(selectedRef.current);
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedRef.current) {
          event.preventDefault();
          deleteLayer(selectedRef.current);
        }
        return;
      }
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (arrows[event.key] && selectedRef.current) {
        event.preventDefault();
        const layer = (activeBoardRef.current.layers || []).find((item) => item.id === selectedRef.current);
        if (!layer || layer.locked) return;
        const step = event.shiftKey ? 10 : 1;
        updateLayer(
          layer.id,
          { x: layer.x + arrows[event.key][0] * step, y: layer.y + arrows[event.key][1] * step },
          { recordHistory: false },
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteLayer, duplicateLayer, redo, undo, updateLayer]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          event.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            if (reader.result) void addImageLayer(String(reader.result), '粘贴图片');
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addImageLayer]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(max-width: 980px)');
    const onBreakpoint = () => setMobilePanel('');
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('[data-testid="design-studio-root"] [aria-haspopup][aria-expanded="true"]')) return;
      setCropState({ active: false });
      if (!maskMode.active) setMobilePanel('');
    };
    media.addEventListener?.('change', onBreakpoint);
    window.addEventListener('keydown', onEscape);
    return () => {
      media.removeEventListener?.('change', onBreakpoint);
      window.removeEventListener('keydown', onEscape);
    };
  }, [maskMode.active]);

  const dropImageFiles = useCallback(
    (files: File[]) => {
      for (const file of files) {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result) void addImageLayer(String(reader.result), file.name);
        };
        reader.readAsDataURL(file);
      }
    },
    [addImageLayer],
  );

  const toggleMobilePanel = useCallback((panel: string) => {
    if (panel === 'assets') setCollapsed(false);
    setMobilePanel((prev) => (prev === panel ? '' : panel));
  }, []);

  return {
    userId,
    projectTitle,
    setProjectTitle,
    boards,
    activeBoardIndex,
    activeBoard,
    setActiveBoardIndex: selectBoard,
    selectedLayerId,
    selectedLayer,
    setSelectedLayerId,
    activeTool,
    setActiveTool,
    collapsed,
    setCollapsed,
    autosave,
    hydrated,
    historyCount: history.length,
    futureCount: future.length,
    undo,
    redo,
    copiedStyle,
    hasCopiedStyle: !!copiedStyle,
    copyOrApplyBoardStyle,
    cropState,
    startCrop,
    applyCrop,
    cancelCrop,
    maskMode,
    maskBrushSize,
    setMaskBrushSize,
    startBrushMask,
    cancelMask,
    snapEnabled,
    setSnapEnabled,
    toast,
    showToast,
    setToast,
    zoom,
    changeZoom,
    fitView,
    applyFitZoom,
    viewportRef,
    userZoomedRef,
    mobilePanel,
    setMobilePanel,
    toggleMobilePanel,
    savedDrafts,
    saveDraft,
    loadDraft,
    deleteDraft,
    selectTemplate,
    addTextPreset,
    addShapeLayer,
    addAssetElement,
    addImageLayer,
    uploadBackgroundImage,
    applyBackgroundPreset,
    addBlankBoard,
    addNewBoard,
    duplicateBoard,
    deleteBoard,
    updateBoard,
    updateArtboard,
    updateLayer,
    commitSnapshot,
    duplicateLayer,
    deleteLayer,
    moveLayerOrder,
    toggleLayerLocked,
    resetBoard,
    resizeBoard,
    flipBackground,
    removeBackgroundImage,
    dropImageFiles,
  };
}

export type DesignEditor = ReturnType<typeof useDesignEditor>;
