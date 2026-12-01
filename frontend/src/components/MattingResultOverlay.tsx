import type { EditorTool, Point } from '../lib/mattingEditor';

/**
 * 结果帧内的叠加层：原图/结果分割对比，或笔刷光标。
 *
 * 2026-11-15 从 `MattingResultEditor` 抽出。两者互斥（对比模式不显示光标），
 * 都挂在结果帧内、随主体一起缩放平移。
 *
 * 2026-11-30 去掉页面 CSS：对比分割线、原图裁切层、两侧标签与滑杆的皮肤
 * 全部内联为 Tailwind，滑杆仍是透明覆盖层（拖动命中保留）。视觉数值与
 * 原 `.background-compare-*` / `.background-*-label` 一致。
 */
interface Props {
  compare: boolean;
  compareSplit: number;
  originalUrl: string;
  /** 笔刷光标在帧内的 CSS 坐标（已扣除平移与缩放前的原图坐标换算） */
  cursor: Point | null;
  tool: EditorTool;
  brushSize: number;
  onCompareSplitChange: (value: number) => void;
}

const COMPARE_LABEL =
  'pointer-events-none absolute top-3.5 z-4 rounded-xl bg-[rgba(38,42,52,0.58)] px-2.25 py-1 text-xs leading-none text-[color:var(--card-bg)]';

export function MattingResultOverlay({
  compare,
  compareSplit,
  originalUrl,
  cursor,
  tool,
  brushSize,
  onCompareSplitChange,
}: Props) {
  if (compare) {
    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 z-1 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
        >
          <img
            className="pointer-events-none absolute inset-0 size-full object-contain select-none [-webkit-user-drag:none]"
            src={originalUrl}
            alt="原图"
            draggable={false}
          />
        </div>
        <span className={`${COMPARE_LABEL} left-3.5`}>原图</span>
        <span className={`${COMPARE_LABEL} right-3.5`}>结果图</span>
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-3 w-0.5 -translate-x-px bg-[var(--card-bg)] shadow-[0_0_0_1px_rgba(38,42,52,0.14),0_0_10px_rgba(0,0,0,0.22)] after:absolute after:top-1/2 after:left-1/2 after:grid after:size-7 after:-translate-x-1/2 after:-translate-y-1/2 after:place-items-center after:rounded-full after:bg-[var(--card-bg)] after:text-[17px] after:font-semibold after:text-[color:var(--brand)] after:shadow-[0_2px_8px_rgba(0,0,0,0.18)] after:content-['‹›']"
          style={{ left: `${compareSplit}%` }}
          aria-hidden="true"
        />
        <input
          className="absolute inset-0 z-5 size-full cursor-ew-resize appearance-none opacity-0"
          type="range"
          min={0}
          max={100}
          value={compareSplit}
          aria-label="调整原图与结果图的对比位置"
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onCompareSplitChange(Number(e.target.value))}
        />
      </>
    );
  }

  if (!cursor || tool === 'hand') return null;

  const repair = tool === 'repair';

  return (
    <i
      className={
        repair
          ? 'pointer-events-none absolute z-8 box-border -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[var(--brand)] bg-[rgba(85,70,216,0.06)]'
          : 'pointer-events-none absolute z-8 box-border -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--brand)] bg-transparent'
      }
      style={{
        left: cursor.x,
        top: cursor.y,
        width: brushSize,
        height: brushSize,
      }}
    />
  );
}