import { Minus, Plus, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import type { ZoomTarget } from '../lib/mattingEditor';
import { Button, ToggleGroup, ToggleGroupItem } from '../ui';

/**
 * 一键抠图结果编辑器的底部条（撤回 / 恢复 / 重置 · 缩放对象 · 缩放步进）。
 *
 * 2026-11-15 从 `MattingResultEditor` 抽出：这里只有「按钮 → 回调」的映射，
 * 撤销栈与缩放状态都在主组件，纯展示以便与顶部工具条分别演进。
 *
 * 2026-11-30 去掉页面 CSS：动作按钮改 shadcn `Button variant="ghost" size="sm"`，
 * 「主体 / 画布」缩放对象改 `ToggleGroup`（单选，`aria-pressed` 由 Radix 维护），
 * 底条本身仍是浮在画布上的 40px 胶囊卡。
 */
interface Props {
  canUndo: boolean;
  canRedo: boolean;
  zoomTarget: ZoomTarget;
  activeZoom: number;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onZoomTargetChange: (target: ZoomTarget) => void;
  onChangeZoom: (delta: number) => void;
}

const ACTION =
  'h-auto gap-1 px-0 text-xs font-normal text-[color:var(--wb-text)] hover:text-[color:var(--brand)] disabled:text-[color:var(--text-desc)] disabled:opacity-55';

export function MattingResultFooter({
  canUndo,
  canRedo,
  zoomTarget,
  activeZoom,
  onUndo,
  onRedo,
  onReset,
  onZoomTargetChange,
  onChangeZoom,
}: Props) {
  return (
    <div className="absolute bottom-4 left-1/2 z-6 flex h-10 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--card-bg)] px-4 shadow-[0_4px_16px_rgba(107,114,128,0.16)] max-[640px]:bottom-2 max-[640px]:h-9 max-[640px]:max-w-[calc(100%-16px)] max-[640px]:gap-1.25 max-[640px]:overflow-x-auto max-[640px]:px-2">
      <Button type="button" variant="ghost" size="sm" className={ACTION} disabled={!canUndo} title="撤回 (Ctrl+Z)" onClick={onUndo}>
        <Undo2 size={16} aria-hidden />
        撤回
      </Button>
      <Button type="button" variant="ghost" size="sm" className={ACTION} disabled={!canRedo} title="恢复 (Ctrl+Shift+Z)" onClick={onRedo}>
        <Redo2 size={16} aria-hidden />
        恢复
      </Button>
      <Button type="button" variant="ghost" size="sm" className={ACTION} title="重置视图与编辑" onClick={onReset}>
        <RotateCcw size={16} aria-hidden />
        重置
      </Button>
      <span className="mx-0 h-4 w-px flex-none bg-[var(--border)]" aria-hidden />
      <ToggleGroup
        type="single"
        value={zoomTarget}
        onValueChange={(next) => {
          if (next === 'subject' || next === 'canvas') onZoomTargetChange(next);
        }}
        aria-label="缩放对象"
        size="sm"
        spacing={0}
        className="h-[26px] rounded-[5px] bg-[var(--border-soft)] p-0.5"
      >
        <ToggleGroupItem
          value="subject"
          className="h-[22px] rounded-[var(--radius-tag)] px-[7px] text-xs font-normal text-[color:var(--text-5)] data-[state=on]:bg-[var(--card-bg)] data-[state=on]:text-[color:var(--brand)] data-[state=on]:shadow-[0_1px_3px_rgba(31,35,41,0.15)]"
        >
          主体
        </ToggleGroupItem>
        <ToggleGroupItem
          value="canvas"
          className="h-[22px] rounded-[var(--radius-tag)] px-[7px] text-xs font-normal text-[color:var(--text-5)] data-[state=on]:bg-[var(--card-bg)] data-[state=on]:text-[color:var(--brand)] data-[state=on]:shadow-[0_1px_3px_rgba(31,35,41,0.15)]"
        >
          画布
        </ToggleGroupItem>
      </ToggleGroup>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={ACTION}
        aria-label="缩小"
        title="缩小 (-)"
        onClick={() => onChangeZoom(-10)}
      >
        <Minus size={16} aria-hidden />
      </Button>
      <span className="min-w-[38px] text-center text-xs text-[color:var(--wb-text)]">{activeZoom}%</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={ACTION}
        aria-label="放大"
        title="放大 (+)"
        onClick={() => onChangeZoom(10)}
      >
        <Plus size={16} aria-hidden />
      </Button>
    </div>
  );
}