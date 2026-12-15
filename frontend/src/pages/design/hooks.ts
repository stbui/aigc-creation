import { useCallback, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ARTBOARD_LAYERS, TEMPLATES, type DesignTemplate } from './constants';
import { TARGET_TEMPLATE_LAYERS } from './templateLayers';
import { TARGET_TEMPLATE_SPECIAL_LAYERS } from './templateSpecialLayers';
import type { DesignBoard, DesignEditorState, DesignElement, DesignElementKind, DesignTemplateLayer, DesignTemplateWithElements, DragSession } from './types';

const DEFAULT_COLORS = { light: { background: '#f7f7f5', panel: '#ffffff', text: '#111111' } };

function elementFromLayer(id: string, index: number, text: string): DesignElement {
  const fontSize = id === 'title' ? 92 : id === 'en-title' ? 24 : id === 'logo' ? 22 : 18;
  return {
    id,
    kind: id === 'hero' ? 'image' : id === 'divider' ? 'shape' : 'text',
    name: text || (id === 'hero' ? '背景图' : '未命名图层'),
    text: id === 'hero' || id === 'divider' ? undefined : text,
    x: id === 'hero' ? 0 : 180 + (index % 2) * 70,
    y: id === 'hero' ? 0 : 190 + index * 110,
    width: id === 'hero' ? 1242 : id === 'divider' ? 760 : Math.max(180, text.length * fontSize * 0.55),
    height: id === 'hero' ? 2208 : id === 'divider' ? 4 : fontSize * 1.35,
    rotation: 0,
    opacity: 100,
    visible: true,
    locked: id === 'hero',
    zIndex: id === 'hero' ? 0 : index + 1,
    color: id === 'divider' ? '#ffffff' : '#ffffff',
    fontSize,
    fontWeight: id === 'title' ? 700 : 500,
    letterSpacing: id === 'title' ? 5 : 2,
    align: 'center',
  };
}

function elementFromTargetLayer(layer: DesignTemplateLayer, index: number, template: DesignTemplate): DesignElement {
  const isImage = layer.type === 'image';
  const isShape = layer.type === 'shape';
  return {
    id: layer.id,
    kind: layer.type,
    name: layer.name ?? layer.text ?? (isShape ? '形状' : isImage ? '图片' : '文字'),
    text: layer.text,
    src: isImage ? template.image : undefined,
    x: layer.x,
    y: layer.y,
    width: layer.width,
    height: layer.height,
    rotation: 0,
    opacity: 100,
    visible: true,
    locked: isImage,
    zIndex: index + 1,
    color: layer.color,
    backgroundColor: layer.backgroundColor,
    borderRadius: layer.borderRadius,
    paddingX: layer.paddingX,
    paddingY: layer.paddingY,
    fontSize: layer.fontSize,
    fontWeight: layer.fontWeight,
    letterSpacing: layer.letterSpacing,
    lineHeight: layer.lineHeight,
    writingMode: layer.writingMode,
    align: layer.textAlign,
    shapeKind: layer.shapeKind,
    fill: layer.fill,
    stroke: layer.stroke,
    strokeWidth: layer.strokeWidth,
  };
}

export function templateToBoard(template: DesignTemplate): DesignBoard {
  const [width, height] = template.size.split('×').map(Number);
  const targetLayers = TARGET_TEMPLATE_LAYERS[template.id] ?? TARGET_TEMPLATE_SPECIAL_LAYERS[template.id];
  const elements = targetLayers?.length
    ? targetLayers.map((layer, index) => elementFromTargetLayer(layer, index, template))
    : template.copy.map((copy, index) => {
      const layer = ARTBOARD_LAYERS[index] ?? ARTBOARD_LAYERS[0];
      return elementFromLayer(layer.id, index, copy);
    });
  if (!targetLayers?.length && template.image) {
    const hero = elements.find((item) => item.id === 'hero');
    if (hero) hero.src = template.image;
    else elements.unshift({ ...elementFromLayer('hero', 0, ''), src: template.image, width, height, name: '背景图' });
  }
  return {
    id: `board-${template.id}`,
    name: template.title,
    width: width || 1242,
    height: height || 2208,
    templateId: template.id,
    backgroundColor: template.backgroundColor ?? '#ffffff',
    backgroundOpacity: template.image ? 100 : 0,
    backgroundImage: template.image || undefined,
    backgroundFlipX: false,
    elements,
  };
}

function cloneBoards(boards: DesignBoard[]) { return structuredClone(boards); }
function addHistory(current: DesignEditorState, boards: DesignBoard[]): DesignEditorState {
  return { ...current, boards, history: [...current.history, cloneBoards(current.boards)].slice(-30), future: [] };
}

export function useDesignEditor() {
  const initialBoard = useMemo(() => templateToBoard(TEMPLATES[0]), []);
  const [state, setState] = useState<DesignEditorState>(() => ({
    boards: [initialBoard], activeBoardId: initialBoard.id, selectedElementId: initialBoard.elements.find((element) => element.kind !== 'image' && !element.locked)?.id ?? null, theme: 'light', zoom: 0.26,
    activeTool: 'templates', openPopover: null, mode: 'select', history: [], future: [],
  }));
  const dragRef = useRef<DragSession | null>(null);
  const board = state.boards.find((item) => item.id === state.activeBoardId) ?? state.boards[0];
  const selectedElement = board?.elements.find((item) => item.id === state.selectedElementId) ?? null;

  const updateBoards = useCallback((updater: (boards: DesignBoard[]) => DesignBoard[]) => {
    setState((current) => addHistory(current, updater(current.boards)));
  }, []);

  const selectElement = useCallback((id: string | null) => {
    setState((current) => ({ ...current, selectedElementId: id, mode: 'select', openPopover: null }));
  }, []);

  const selectTemplate = useCallback((template: DesignTemplate) => {
    const nextBoard = templateToBoard(template);
    setState((current) => {
      const boards = current.boards.map((item) => item.id === current.activeBoardId ? { ...nextBoard, id: item.id } : item);
      return { ...addHistory(current, boards), selectedElementId: boards.find((item) => item.id === current.activeBoardId)?.elements.find((element) => element.id !== 'hero')?.id ?? null, activeTool: 'templates' };
    });
  }, []);

  const setTheme = useCallback(() => setState((current) => ({ ...current, theme: current.theme === 'light' ? 'dark' : 'light' })), []);
  const setZoom = useCallback((zoom: number) => setState((current) => ({ ...current, zoom: Math.min(1.5, Math.max(0.05, zoom)) })), []);
  const setTool = useCallback((activeTool: string) => setState((current) => ({ ...current, activeTool, openPopover: null })), []);
  const togglePopover = useCallback((name: DesignEditorState['openPopover']) => setState((current) => ({ ...current, openPopover: current.openPopover === name ? null : name })), []);
  const setMode = useCallback((mode: DesignEditorState['mode']) => setState((current) => ({ ...current, mode, openPopover: null })), []);

  const patchElement = useCallback((id: string, patch: Partial<DesignElement>) => {
    updateBoards((boards) => boards.map((item) => item.id !== state.activeBoardId ? item : { ...item, elements: item.elements.map((element) => element.id === id ? { ...element, ...patch } : element) }));
  }, [state.activeBoardId, updateBoards]);

  const patchBoard = useCallback((patch: Partial<DesignBoard>) => {
    updateBoards((boards) => boards.map((item) => item.id === state.activeBoardId ? { ...item, ...patch } : item));
  }, [state.activeBoardId, updateBoards]);

  const deleteElement = useCallback((id: string) => {
    updateBoards((boards) => boards.map((item) => item.id !== state.activeBoardId ? item : { ...item, elements: item.elements.filter((element) => element.id !== id) }));
    setState((current) => ({ ...current, selectedElementId: current.selectedElementId === id ? null : current.selectedElementId }));
  }, [state.activeBoardId, updateBoards]);

  const duplicateElement = useCallback((id: string) => {
    const duplicatedId = `${id}-copy-${Date.now()}`;
    updateBoards((boards) => boards.map((item) => {
      if (item.id !== state.activeBoardId) return item;
      const source = item.elements.find((element) => element.id === id);
      if (!source) return item;
      return { ...item, elements: [...item.elements, { ...source, id: duplicatedId, name: `${source.name} 副本`, x: source.x + 24, y: source.y + 24, zIndex: item.elements.length + 1 }] };
    }));
    setState((current) => ({ ...current, selectedElementId: duplicatedId }));
  }, [state.activeBoardId, updateBoards]);

  const addElement = useCallback((kind: DesignElementKind, options: Partial<DesignElement> = {}) => {
    let createdId: string | null = null;
    updateBoards((boards) => boards.map((item) => {
      if (item.id !== state.activeBoardId) return item;
      createdId = `${kind}-${Date.now()}`;
      const defaults: DesignElement = {
        id: createdId, kind, name: kind === 'text' ? '新文字' : kind === 'shape' ? '矩形' : '新图片',
        text: kind === 'text' ? '双击编辑文字' : undefined, x: item.width / 2 - 160, y: item.height / 2 - 50,
        width: kind === 'shape' ? 320 : 320, height: kind === 'shape' ? 120 : 80, rotation: 0, opacity: 100,
        visible: true, locked: false, zIndex: item.elements.length + 1, color: kind === 'shape' ? '#246bfe' : '#111111',
        fontSize: 36, fontWeight: 600, letterSpacing: 0, align: 'center', ...options,
      };
      return { ...item, elements: [...item.elements, defaults] };
    }));
    if (createdId) setState((current) => ({ ...current, selectedElementId: createdId }));
  }, [state.activeBoardId, updateBoards]);

  const moveElement = useCallback((event: PointerEvent) => {
    const session = dragRef.current;
    if (!session) return;
    const scale = Math.max(state.zoom, 0.05);
    const dx = (event.clientX - session.startX) / scale;
    const dy = (event.clientY - session.startY) / scale;
    setState((current) => ({
      ...current,
      boards: current.boards.map((item) => {
        if (item.id !== current.activeBoardId) return item;
        return {
          ...item,
          elements: item.elements.map((element) => {
            if (element.id !== session.elementId) return element;
            if (session.operation === 'move') return { ...element, x: session.originX + dx, y: session.originY + dy };
            if (session.operation === 'rotate') return { ...element, rotation: session.originRotation + dx * 0.8 };
            const signedX = session.handle?.includes('w') ? -dx : dx;
            const signedY = session.handle?.includes('n') ? -dy : dy;
            const width = Math.max(24, session.originWidth + signedX);
            const height = Math.max(24, session.originHeight + signedY);
            return {
              ...element,
              width,
              height,
              x: session.handle?.includes('w') ? session.originX + session.originWidth - width : session.originX,
              y: session.handle?.includes('n') ? session.originY + session.originHeight - height : session.originY,
            };
          }),
        };
      }),
    }));
  }, [state.zoom]);

  const endDrag = useCallback(() => {
    const session = dragRef.current;
    dragRef.current = null;
    window.removeEventListener('pointermove', moveElement);
    window.removeEventListener('pointerup', endDrag);
    if (!session) return;
    setState((current) => {
      const before = JSON.stringify(session.beforeBoards);
      const after = JSON.stringify(current.boards);
      return before === after ? current : { ...current, history: [...current.history, session.beforeBoards].slice(-30), future: [] };
    });
  }, [moveElement]);

  const startTransform = useCallback((event: ReactPointerEvent, element: DesignElement, operation: DragSession['operation'] = 'move', handle?: DragSession['handle']) => {
    event.stopPropagation();
    if (element.locked) return;
    selectElement(element.id);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = { elementId: element.id, startX: event.clientX, startY: event.clientY, originX: element.x, originY: element.y, originWidth: element.width, originHeight: element.height, originRotation: element.rotation, operation, handle, beforeBoards: cloneBoards(state.boards) };
    window.addEventListener('pointermove', moveElement);
    window.addEventListener('pointerup', endDrag, { once: true });
  }, [endDrag, moveElement, selectElement, state.boards]);

  const undo = useCallback(() => setState((current) => { const previous = current.history[current.history.length - 1]; if (!previous) return current; return { ...current, boards: previous, history: current.history.slice(0, -1), future: [cloneBoards(current.boards), ...current.future].slice(0, 30) }; }), []);
  const redo = useCallback(() => setState((current) => { const next = current.future[0]; if (!next) return current; return { ...current, boards: next, history: [...current.history, cloneBoards(current.boards)].slice(-30), future: current.future.slice(1) }; }), []);

  const addBoard = useCallback(() => setState((current) => { const next = { ...templateToBoard(TEMPLATES[0]), id: `board-${Date.now()}`, name: `画板 ${current.boards.length + 1}` }; return { ...addHistory(current, [...current.boards, next]), activeBoardId: next.id, selectedElementId: next.elements.find((element) => element.id !== 'hero')?.id ?? null }; }), []);
  const duplicateBoard = useCallback((id: string) => setState((current) => { const source = current.boards.find((item) => item.id === id); if (!source) return current; const next = structuredClone(source); next.id = `board-${Date.now()}`; next.name = `${source.name} 副本`; return { ...addHistory(current, [...current.boards, next]), activeBoardId: next.id, selectedElementId: null }; }), []);
  const deleteBoard = useCallback((id: string) => setState((current) => { if (current.boards.length === 1) return current; const boards = current.boards.filter((item) => item.id !== id); return { ...addHistory(current, boards), activeBoardId: current.activeBoardId === id ? boards[0].id : current.activeBoardId, selectedElementId: null }; }), []);
  const setActiveBoard = useCallback((id: string) => setState((current) => ({ ...current, activeBoardId: id, selectedElementId: null, openPopover: null })), []);
  const restoreBoard = useCallback((savedBoard: DesignBoard) => setState((current) => {
    const restored = structuredClone(savedBoard);
    restored.id = current.activeBoardId;
    const boards = current.boards.map((item) => item.id === current.activeBoardId ? restored : item);
    return { ...addHistory(current, boards), selectedElementId: restored.elements.find((element) => element.kind !== 'image' && !element.locked)?.id ?? null, activeTool: 'mine', openPopover: null };
  }), []);

  return { state, board, selectedElement, canUndo: state.history.length > 0, canRedo: state.future.length > 0, selectElement, selectTemplate, setTheme, setZoom, setTool, togglePopover, setMode, patchElement, patchBoard, deleteElement, duplicateElement, addElement, startTransform, undo, redo, addBoard, duplicateBoard, deleteBoard, setActiveBoard, restoreBoard };
}

export function templateWithElements(template: DesignTemplate): DesignTemplateWithElements { const board = templateToBoard(template); return { ...template, width: board.width, height: board.height, elements: board.elements }; }
export const DESIGN_DEFAULT_COLORS = DEFAULT_COLORS;
