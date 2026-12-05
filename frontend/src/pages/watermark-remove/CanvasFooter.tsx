import { Minus, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';

import { cn } from '../../ui';
import { SHORTCUT_HINT } from './constants';
import {
  RD_FOOTER_BTN,
  RD_SHORTCUT_HINT,
  RD_TOOL_DIVIDER,
  RD_ZOOM_VALUE,
} from '../../components/redrawClasses';

const ACTION_BUTTON = cn(RD_FOOTER_BTN, 'h-9 justify-center px-2 focus-visible:outline-brand');
const ZOOM_BUTTON = cn(RD_FOOTER_BTN, 'size-9 justify-center focus-visible:outline-brand');

interface CanvasFooterProps {
  canUndo: boolean;
  canRedo: boolean;
  /** 有标注时才允许清空 */
  painted: boolean;
  zoom: number;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/** 画布底部操作条：撤回 / 恢复 / 清空、缩放与快捷键提示。 */
export function CanvasFooter({
  canUndo,
  canRedo,
  painted,
  zoom,
  onUndo,
  onRedo,
  onClear,
  onZoomIn,
  onZoomOut,
}: CanvasFooterProps) {
  return (
    <>
      <div
        className="absolute bottom-10 left-1/2 z-5 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-lg border border-border bg-card p-1 shadow-[var(--shadow-2)] max-[900px]:bottom-3"
        data-testid="redraw-canvas-footer"
      >
        <button
          type="button"
          className={ACTION_BUTTON}
          disabled={!canUndo}
          title="撤回 (Ctrl+Z)"
          onClick={onUndo}
        >
          <Undo2 size={16} />
          撤回
        </button>
        <button
          type="button"
          className={ACTION_BUTTON}
          disabled={!canRedo}
          title="恢复 (Ctrl+Shift+Z)"
          onClick={onRedo}
        >
          <Redo2 size={16} />
          恢复
        </button>
        <button
          type="button"
          className={ACTION_BUTTON}
          disabled={!painted}
          onClick={onClear}
        >
          <Trash2 size={16} />
          清空
        </button>
        <span aria-hidden="true" className={RD_TOOL_DIVIDER} />
        <button
          type="button"
          className={ZOOM_BUTTON}
          aria-label="缩小"
          title="缩小 (-)"
          onClick={onZoomOut}
        >
          <Minus size={16} />
        </button>
        <span className={cn(RD_ZOOM_VALUE, 'min-w-9 tabular-nums')}>
          {zoom}%
        </span>
        <button
          type="button"
          className={ZOOM_BUTTON}
          aria-label="放大"
          title="放大 (+)"
          onClick={onZoomIn}
        >
          <Plus size={16} />
        </button>
      </div>
      {/* 提示相对画布舞台定位；嵌在绝对定位的操作条内会以操作条为包含块而压住按钮 */}
      <div
        className={cn(RD_SHORTCUT_HINT, 'max-[900px]:hidden')}
        data-testid="redraw-shortcut-hint"
      >
        {SHORTCUT_HINT}
      </div>
    </>
  );
}
