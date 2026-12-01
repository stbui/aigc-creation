import { Minus, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';

import { cn } from '../../ui';
import { SHORTCUT_HINT } from '../local-redraw/constants';
import {
  RD_FOOTER_BTN,
  RD_ZOOM_BTN,
  RD_SHORTCUT_HINT,
  RD_TOOL_DIVIDER,
  RD_ZOOM_VALUE,
} from '../../components/redrawClasses';

interface WatermarkRemoveCanvasFooterProps {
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
export function WatermarkRemoveCanvasFooter({
  canUndo,
  canRedo,
  painted,
  zoom,
  onUndo,
  onRedo,
  onClear,
  onZoomIn,
  onZoomOut,
}: WatermarkRemoveCanvasFooterProps) {
  return (
    <>
      <div
        className={`absolute bottom-[45px] left-1/2 z-5 flex h-10 items-center gap-2! py-0! px-4! -translate-x-1/2 rounded-[var(--radius-control)] bg-[var(--card-bg)] shadow-[0_4px_16px_rgba(107,114,128,0.16)]`}
        data-testid="redraw-canvas-footer"
      >
        <button
          type="button"
          className={cn(
            RD_FOOTER_BTN,
            'h-[18px]! w-[51px] justify-center! px-0! text-[color:var(--text-desc)]! [&>svg]:size-4 max-[900px]:box-border max-[900px]:w-10 max-[900px]:h-[18.5px] max-[900px]:p-px max-[900px]:px-1.5',
          )}
          disabled={!canUndo}
          title="撤回 (Ctrl+Z)"
          onClick={onUndo}
        >
          <Undo2 size={16} />
          撤回
        </button>
        <button
          type="button"
          className={cn(
            RD_FOOTER_BTN,
            'h-[18px]! w-[51px] justify-center! px-0! text-[color:var(--text-desc)]! [&>svg]:size-4 max-[900px]:box-border max-[900px]:w-10 max-[900px]:h-[18.5px] max-[900px]:p-px max-[900px]:px-1.5',
          )}
          disabled={!canRedo}
          title="恢复 (Ctrl+Shift+Z)"
          onClick={onRedo}
        >
          <Redo2 size={16} />
          恢复
        </button>
        <button
          type="button"
          className={cn(
            RD_FOOTER_BTN,
            'h-[18px]! w-[51px] justify-center! px-0! text-[color:var(--text-desc)]! [&>svg]:size-4 max-[900px]:box-border max-[900px]:w-10 max-[900px]:h-[18.5px] max-[900px]:p-px max-[900px]:px-1.5',
          )}
          disabled={!painted}
          onClick={onClear}
        >
          <Trash2 size={16} />
          清空
        </button>
        <b className={cn(RD_TOOL_DIVIDER, 'mx-0! max-[900px]:w-0')} />
        <button
          type="button"
          className={cn(
            RD_FOOTER_BTN,
            RD_ZOOM_BTN,
            'w-[26px]! max-[900px]:w-[12.5px] max-[900px]:p-px max-[900px]:px-1.5',
          )}
          aria-label="缩小"
          title="缩小 (-)"
          onClick={onZoomOut}
        >
          <Minus size={16} />
        </button>
        <span
          className={cn(
            RD_ZOOM_VALUE,
            'w-[31px]! min-w-[31px]! max-[900px]:w-[30.9px] max-[900px]:min-w-[30.9px]',
          )}
        >
          {zoom}%
        </span>
        <button
          type="button"
          className={cn(
            RD_FOOTER_BTN,
            RD_ZOOM_BTN,
            'w-[26px]! max-[900px]:w-[12.5px] max-[900px]:p-px max-[900px]:px-1.5',
          )}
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
