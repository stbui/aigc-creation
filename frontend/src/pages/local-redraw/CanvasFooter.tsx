import { Minus, Plus, Redo2, Trash2, Undo2 } from 'lucide-react';

import {
  RD_FOOTER_BTN,
  RD_SHORTCUT_HINT,
  RD_TOOL_DIVIDER,
  RD_ZOOM_BTN,
  RD_ZOOM_VALUE,
  cn,
} from './components';
import { SHORTCUT_HINT } from './constants';

interface LocalRedrawCanvasFooterProps {
  canUndo: boolean;
  canRedo: boolean;
  /** 参考图 / 遮罩上传期间禁止清空与撤回，避免与上传竞态 */
  busy: boolean;
  /** 提交期间整条置灰失焦（画布仍可见，标注不丢） */
  dimmed: boolean;
  zoom: number;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/** 画布底部操作条：撤回 / 恢复 / 清空、缩放与快捷键提示。 */
export function LocalRedrawCanvasFooter({
  canUndo,
  canRedo,
  busy,
  dimmed,
  zoom,
  onUndo,
  onRedo,
  onClear,
  onZoomIn,
  onZoomOut,
}: LocalRedrawCanvasFooterProps) {
  const dimmedClass = dimmed ? ' pointer-events-none opacity-[0.72]' : '';

  return (
    <>
      <div
        className={`absolute bottom-[45px] left-1/2 z-5 flex h-10 items-center gap-2! py-0! px-4! -translate-x-1/2 rounded-[var(--radius-control)] bg-[var(--card-bg)] shadow-[var(--shadow-2)]${dimmedClass}`}
        data-testid="redraw-canvas-footer"
      >
        <button
          type="button"
          className={cn(RD_FOOTER_BTN, 'px-0!')}
          disabled={!canUndo || busy || dimmed}
          title="撤回 (Ctrl+Z)"
          onClick={onUndo}
        >
          <Undo2 size={16} />
          撤回
        </button>
        <button
          type="button"
          className={cn(RD_FOOTER_BTN, 'px-0!')}
          disabled={!canRedo || busy || dimmed}
          title="恢复 (Ctrl+Shift+Z)"
          onClick={onRedo}
        >
          <Redo2 size={16} />
          恢复
        </button>
        <button
          type="button"
          className={cn(RD_FOOTER_BTN, 'px-0!')}
          disabled={busy || dimmed}
          onClick={onClear}
        >
          <Trash2 size={16} />
          清空
        </button>
        <span className={RD_TOOL_DIVIDER} />
        <button
          type="button"
          className={cn(RD_FOOTER_BTN, RD_ZOOM_BTN)}
          aria-label="缩小"
          title="缩小 (-)"
          disabled={dimmed}
          onClick={onZoomOut}
        >
          <Minus size={16} />
        </button>
        <span className={cn(RD_ZOOM_VALUE, 'min-w-10!')}>{zoom}%</span>
        <button
          type="button"
          className={cn(RD_FOOTER_BTN, RD_ZOOM_BTN)}
          aria-label="放大"
          title="放大 (+)"
          disabled={dimmed}
          onClick={onZoomIn}
        >
          <Plus size={16} />
        </button>
      </div>
      {/* 提示相对画布舞台定位；嵌在绝对定位的操作条内会以操作条为包含块而压住按钮 */}
      <p className={`${RD_SHORTCUT_HINT} max-[1200px]:hidden`} data-testid="redraw-shortcut-hint">
        {SHORTCUT_HINT}
      </p>
    </>
  );
}
