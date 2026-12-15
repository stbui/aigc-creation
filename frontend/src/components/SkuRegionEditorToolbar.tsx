import { Brush, Circle, Eraser, Hand, Redo2, Square, Trash2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';

import { Button, Slider, ToggleGroup, ToggleGroupItem, cn } from '../ui';
import {
  RD_LOCAL_TOPBAR,
  RD_SHORTCUT_HINT,
  RD_TOOL_ACTIVE,
  RD_TOOL_BRUSH,
  RD_TOOL_BTN,
  RD_TOOL_DIVIDER,
  RD_ZOOM_BTN,
  RD_ZOOM_VALUE,
} from './redrawClasses';
import type { SkuTool } from '../lib/skuRegionGeometry';

/**
 * SKU 区域编辑器的顶部工具栏与底部操作条。
 *
 * 布局与局部重绘保持同构：工具选择浮在舞台顶部，撤销 / 重做 / 清空 / 缩放
 * 收到舞台底部，中央只保留图片和区域标记，避免操作控件挤占画布空间。
 */
interface Props {
  tool: SkuTool;
  onToolChange: (tool: SkuTool) => void;
  brushSize: number;
  onBrushSizeChange: (size: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  canClear: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

const TOOLS: Array<{ value: SkuTool; label: string; icon: typeof Hand }> = [
  { value: 'hand', label: '抓手', icon: Hand },
  { value: 'rect', label: '矩形', icon: Square },
  { value: 'ellipse', label: '椭圆', icon: Circle },
  { value: 'brush', label: '画笔', icon: Brush },
  { value: 'eraser', label: '橡皮', icon: Eraser },
];

const TOOLBAR =
  'box-border flex h-10 min-h-10 w-[532px] max-w-[calc(100%_-_32px)]! flex-nowrap! items-center! gap-1! overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--card-bg)] px-3! py-1! shadow-[var(--shadow-2)] max-[1200px]:w-full! max-[1200px]:max-w-none! max-[1200px]:overflow-x-auto! max-[1200px]:overflow-y-hidden! max-[1200px]:justify-start!';

const TOOL_BUTTON =
  'inline-flex h-[30px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border-0 bg-transparent p-1! text-xs leading-[18px] text-muted-foreground hover:not-disabled:text-brand hover:not-disabled:bg-brand-bg disabled:cursor-not-allowed! disabled:opacity-45!';

export function SkuRegionEditorToolbar({
  tool,
  onToolChange,
  brushSize,
  onBrushSizeChange,
  canUndo,
  canRedo,
  canClear,
  onUndo,
  onRedo,
  onClear,
  zoom,
  onZoomChange,
}: Props) {
  return (
    <>
      <div className={RD_LOCAL_TOPBAR}>
        <div className={TOOLBAR} role="toolbar" aria-label="区域编辑工具" data-testid="sku-region-toolbar">
          <ToggleGroup
            type="single"
            value={tool}
            onValueChange={(next) => next && onToolChange(next as SkuTool)}
            aria-label="绘制工具"
            size="sm"
            className="gap-0.5"
          >
            {TOOLS.map(({ value, label, icon: Icon }) => (
              <ToggleGroupItem
                key={value}
                value={value}
                aria-label={label}
                title={label}
                size="sm"
                className={cn(TOOL_BUTTON, 'data-[state=on]:bg-brand-bg! data-[state=on]:text-brand!', value === tool && RD_TOOL_ACTIVE)}
              >
                <Icon size={16} aria-hidden />
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <label className={cn(RD_TOOL_BRUSH, 'ml-auto!')}>
            <span className="sr-only">画笔大小</span>
            <Slider
              value={[brushSize]}
              min={6}
              max={48}
              step={1}
              thumbAriaLabel="画笔大小"
              className="w-[100px]"
              onValueChange={(next) => onBrushSizeChange(next[0] ?? brushSize)}
            />
            <output className="min-w-8 rounded-[10px] bg-[var(--surface)] px-[7px] py-[2px] text-center text-xs text-[color:var(--text-5)]">
              {brushSize}
            </output>
          </label>
        </div>
      </div>

      <div
        className="absolute bottom-[45px] left-1/2 z-5 flex h-10 items-center gap-2! px-4! py-0! -translate-x-1/2 rounded-[var(--radius-control)] bg-[var(--card-bg)] shadow-[var(--shadow-2)]"
        data-testid="sku-region-footer"
      >
        <Button type="button" variant="ghost" className={cn(RD_TOOL_BTN, 'px-0!')} disabled={!canUndo} title="撤回" onClick={onUndo}>
          <Undo2 size={16} aria-hidden />
          撤回
        </Button>
        <Button type="button" variant="ghost" className={cn(RD_TOOL_BTN, 'px-0!')} disabled={!canRedo} title="恢复" onClick={onRedo}>
          <Redo2 size={16} aria-hidden />
          恢复
        </Button>
        <Button type="button" variant="ghost" className={cn(RD_TOOL_BTN, 'px-0!')} disabled={!canClear} title="清空" onClick={onClear}>
          <Trash2 size={16} aria-hidden />
          清空
        </Button>
        <span className={RD_TOOL_DIVIDER} aria-hidden />
        <Button
          type="button"
          variant="ghost"
          className={cn(RD_TOOL_BTN, RD_ZOOM_BTN)}
          aria-label="缩小"
          title="缩小"
          disabled={zoom <= 1}
          onClick={() => onZoomChange(Math.max(1, zoom - 0.25))}
        >
          <ZoomOut size={16} aria-hidden />
        </Button>
        <span className={cn(RD_ZOOM_VALUE, 'min-w-10!')}>{Math.round(zoom * 100)}%</span>
        <Button
          type="button"
          variant="ghost"
          className={cn(RD_TOOL_BTN, RD_ZOOM_BTN)}
          aria-label="放大"
          title="放大"
          disabled={zoom >= 2.5}
          onClick={() => onZoomChange(Math.min(2.5, zoom + 0.25))}
        >
          <ZoomIn size={16} aria-hidden />
        </Button>
      </div>

      <p className={`${RD_SHORTCUT_HINT} max-[1200px]:hidden`} data-testid="sku-region-shortcut-hint">
        抓手可移动区域或画布 · Delete 删除选中区域 · Ctrl/⌘ + Z 撤销
      </p>
    </>
  );
}
