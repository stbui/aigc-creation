import type { CSSProperties } from 'react';
import { Columns2, Download, Eraser, Hand, Wrench } from 'lucide-react';
import { BRUSH_MAX, BRUSH_MIN, type EditorTool } from '../lib/mattingEditor';
import { Toggle } from '../ui';

/**
 * 一键抠图结果编辑器的顶部工具条（抓手 / 对比 / 擦除 / 修补 + 笔刷大小 + 下载）。
 *
 * 2026-11-15 从 `MattingResultEditor` 抽出：工具条只表达「当前选中哪个工具」，
 * 编辑状态与像素操作都在主组件与 `lib/mattingEditor`。
 *
 * 2026-11-30 去掉页面 CSS：四个工具按钮与「对比」改用 shadcn `Toggle`
 * （`aria-pressed` 由 Radix 维护，键盘与焦点环由底座负责），笔刷滑杆沿用
 * `LocalRedrawToolbar` 已验证的 Tailwind 轨道 / 滑块写法，`<b>` 分隔符改为
 * `Separator` 语义的细线原子。工具条本身是浮在画布上的 40px 胶囊卡。
 */
interface Props {
  tool: EditorTool;
  compare: boolean;
  brushSize: number;
  downloading: boolean;
  onSelectTool: (tool: EditorTool) => void;
  onToggleCompare: () => void;
  onBrushSizeChange: (size: number) => void;
  onDownload: () => void;
}

const TOOL_BTN = [
  'h-[30px] min-w-0 flex-none gap-1 rounded-[6px] px-1 text-xs font-normal',
  'text-[color:var(--wb-text)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)]',
  'aria-pressed:bg-[var(--wb-flow-income-bg)] aria-pressed:text-[color:var(--brand)]',
  'aria-pressed:shadow-[inset_0_0_0_1px_rgba(85,70,216,0.1)]',
  'disabled:opacity-50 disabled:cursor-wait',
].join(' ');

const RANGE = [
  'h-4 w-[100px] cursor-pointer appearance-none border-0 bg-transparent p-0 outline-none max-[640px]:w-[72px]',
  '[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-[10px]',
  '[&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--brand)_0_var(--range-progress),var(--surface)_var(--range-progress)_100%)]',
  '[&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-[18px]',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px]',
  '[&::-webkit-slider-thumb]:border-[var(--brand)] [&::-webkit-slider-thumb]:bg-[var(--card-bg)]',
  '[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-[10px] [&::-moz-range-track]:bg-[var(--surface)]',
  '[&::-moz-range-progress]:h-1 [&::-moz-range-progress]:rounded-[10px] [&::-moz-range-progress]:bg-[var(--brand)]',
  '[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:rounded-full',
  '[&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[var(--brand)] [&::-moz-range-thumb]:bg-[var(--card-bg)]',
].join(' ');

const DIVIDER = 'mx-0 h-4 w-px flex-none bg-[var(--border)]';

export function MattingResultToolbar({
  tool,
  compare,
  brushSize,
  downloading,
  onSelectTool,
  onToggleCompare,
  onBrushSizeChange,
  onDownload,
}: Props) {
  const rangeProgress = `${((brushSize - BRUSH_MIN) / (BRUSH_MAX - BRUSH_MIN)) * 100}%`;

  return (
    <div
      className="absolute top-4 left-1/2 z-6 box-border flex h-10 w-[min(440px,calc(100%-32px))] min-w-0 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--card-bg)] px-2.5 shadow-[0_4px_8px_rgba(107,114,128,0.2)] max-[640px]:top-2 max-[640px]:h-auto max-[640px]:min-h-10 max-[640px]:gap-0.75 max-[640px]:overflow-x-auto max-[640px]:px-2 max-[640px]:py-1.25"
      role="toolbar"
      aria-label="一键抠图结果工具"
    >
      <Toggle
        size="sm"
        pressed={tool === 'hand' && !compare}
        aria-label="抓手"
        className={TOOL_BTN}
        onPressedChange={() => onSelectTool('hand')}
      >
        <Hand size={16} aria-hidden />
        抓手
      </Toggle>
      <Toggle
        size="sm"
        pressed={compare}
        aria-label="对比"
        className={TOOL_BTN}
        onPressedChange={onToggleCompare}
      >
        <Columns2 size={16} aria-hidden />
        对比
      </Toggle>
      <span className={DIVIDER} aria-hidden />
      <Toggle
        size="sm"
        pressed={tool === 'eraser' && !compare}
        aria-label="擦除"
        className={TOOL_BTN}
        onPressedChange={() => onSelectTool('eraser')}
      >
        <Eraser size={16} aria-hidden />
        擦除
      </Toggle>
      <Toggle
        size="sm"
        pressed={tool === 'repair' && !compare}
        aria-label="修补"
        className={TOOL_BTN}
        onPressedChange={() => onSelectTool('repair')}
      >
        <Wrench size={16} aria-hidden />
        修补
      </Toggle>
      <input
        aria-label="工具大小"
        type="range"
        min={BRUSH_MIN}
        max={BRUSH_MAX}
        value={brushSize}
        className={RANGE}
        style={{ ['--range-progress' as string]: rangeProgress } as CSSProperties}
        onChange={(e) => onBrushSizeChange(Number(e.target.value))}
      />
      <output className="min-w-8 rounded-[10px] bg-[var(--surface)] px-[7px] py-0.5 text-center text-xs text-[color:var(--text-5)]">
        {brushSize}
      </output>
      <span className={DIVIDER} aria-hidden />
      <button
        type="button"
        className={`${TOOL_BTN} ml-auto w-7 min-w-7 px-1 text-[color:var(--brand)]`}
        aria-label="下载图片"
        title="下载图片"
        disabled={downloading}
        onClick={onDownload}
      >
        <Download size={16} aria-hidden />
      </button>
    </div>
  );
}