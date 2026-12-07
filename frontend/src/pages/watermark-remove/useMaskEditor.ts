import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  WatermarkMaskHandle,
  WatermarkMaskRegion,
  WatermarkMaskTool,
} from './components';
import { ZOOM_DEFAULT, ZOOM_STEP } from './constants';
import { clampZoom } from './utils';

/** 遮罩编辑器的可见交互状态与键盘操作。 */
export function useMaskEditor() {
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

  const onState = useCallback(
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

  const onRemoveRegion = useCallback((id: number) => {
    painter.current?.remove(id);
  }, []);
  const onZoomIn = useCallback(() => setZoom((value) => clampZoom(value, ZOOM_STEP)), []);
  const onZoomOut = useCallback(() => setZoom((value) => clampZoom(value, -ZOOM_STEP)), []);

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
    onState,
    onRemoveRegion,
    onZoomIn,
    onZoomOut,
    reset,
    clear,
  };
}
