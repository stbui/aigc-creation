import { cn } from './components';
import {
  COUNT_OPTIONS,
  DURATION_MAX,
  DURATION_MIN,
  RATIO_OPTIONS,
  RESOLUTION_OPTIONS,
  type WorkbenchParams,
} from './constants';

interface ParamsPopoverProps {
  params: WorkbenchParams;
  onChange: (next: WorkbenchParams) => void;
}

/** 底部参数胶囊展开的浮层（清晰度 / 时长 / 画面比例 / 数量，按参考页样式）。 */
export function ParamsPopover({ params, onChange }: ParamsPopoverProps) {
  const segmented = (active: boolean) =>
    cn(
      'h-[34px] cursor-pointer rounded-[9px] border-0 text-[12.5px] font-medium transition-colors',
      active
        ? 'bg-[var(--text-strong)] text-[color:var(--card-bg)]'
        : 'bg-transparent text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]',
    );

  return (
    <div
      className="absolute right-0 bottom-full left-0 z-30 mb-2 grid max-w-[calc(100vw-16px)] gap-[13px] rounded-[16px] border border-[var(--border-soft)] bg-[var(--card-bg)] px-4 py-[15px] shadow-[var(--shadow-3)]"
      role="dialog"
      aria-label="生成参数"
    >
      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2 text-xs leading-4">
          <span className="text-[color:var(--text-body)]">生成清晰度</span>
          <span className="font-medium text-[color:var(--wb-text)]">{params.resolution}</span>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--surface)] p-1">
          {RESOLUTION_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={params.resolution === option}
              className={segmented(params.resolution === option)}
              onClick={() => onChange({ ...params, resolution: option })}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2 text-xs leading-4">
          <span className="text-[color:var(--text-body)]">
            生成时长 <b className="font-medium text-[color:var(--wb-text)]">{params.duration}s</b>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-[11px] text-[color:var(--text-desc)] tabular-nums">
            {DURATION_MIN}s
          </span>
          <input
            type="range"
            min={DURATION_MIN}
            max={DURATION_MAX}
            step={1}
            value={params.duration}
            aria-label="生成时长"
            className="h-1.5 w-full cursor-pointer accent-[var(--text-strong)]"
            onChange={(event) => onChange({ ...params, duration: Number(event.target.value) })}
          />
          <span className="shrink-0 text-[11px] text-[color:var(--text-desc)] tabular-nums">
            {DURATION_MAX}s
          </span>
        </div>
      </section>

      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2 text-xs leading-4">
          <span className="text-[color:var(--text-body)]">画面比例</span>
          <span className="font-medium text-[color:var(--wb-text)]">{params.ratio}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {RATIO_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={params.ratio === option}
              className={cn(
                'h-[46px] cursor-pointer rounded-[9px] border-0 text-[11.5px] font-medium transition-colors',
                params.ratio === option
                  ? 'bg-[var(--text-strong)] text-[color:var(--card-bg)]'
                  : 'bg-[var(--surface)] text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]',
              )}
              onClick={() => onChange({ ...params, ratio: option })}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2 text-xs leading-4">
          <span className="text-[color:var(--text-body)]">生成数量</span>
          <span className="font-medium text-[color:var(--wb-text)]">{params.count}</span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-[10px] bg-[var(--surface)] p-1">
          {COUNT_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={params.count === option}
              className={segmented(params.count === option)}
              onClick={() => onChange({ ...params, count: option })}
            >
              {option}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
