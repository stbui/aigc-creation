import { Plus, Trash2 } from 'lucide-react';

import { DURATION_MAX, DURATION_MIN, type StoryboardShot } from './constants';
import { clamp, shotsTotal } from './utils';

interface StoryboardEditorProps {
  shots: StoryboardShot[];
  onChange: (shots: StoryboardShot[]) => void;
  onCancel: () => void;
}

/** 自定义分镜编辑区：镜头卡片 + 时长 + 描述，总时长实时汇总（参考页样式）。 */
export function StoryboardEditor({ shots, onChange, onCancel }: StoryboardEditorProps) {
  const updateShot = (id: string, patch: Partial<StoryboardShot>) => {
    onChange(shots.map((shot) => (shot.id === id ? { ...shot, ...patch } : shot)));
  };

  const removeShot = (id: string) => {
    if (shots.length <= 1) return;
    onChange(shots.filter((shot) => shot.id !== id));
  };

  const addShot = () => {
    onChange([
      ...shots,
      { id: `shot-${Date.now()}-${shots.length + 1}`, seconds: 2, text: '' },
    ]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-0 py-0.5 text-xs font-medium text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]"
          onClick={onCancel}
        >
          ← 取消自定义分镜
        </button>
        <span className="text-xs text-[color:var(--text-desc)] tabular-nums">
          总计 {shotsTotal(shots)}s
        </span>
      </div>

      <div className="grid max-h-[300px] gap-3 overflow-y-auto pr-0.5">
        {shots.map((shot, index) => (
          <div
            key={shot.id}
            className="grid gap-2 rounded-[12px] bg-[var(--card-bg)] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-[26px] items-center rounded-full bg-[var(--surface)] px-2.5 text-xs font-semibold text-[color:var(--wb-text)]">
                  镜头{index + 1}
                </span>
                <label className="inline-flex h-[26px] items-center gap-1 rounded-full bg-[var(--surface)] px-2 text-xs text-[color:var(--wb-text)]">
                  <input
                    type="number"
                    min={DURATION_MIN}
                    max={DURATION_MAX}
                    value={shot.seconds}
                    aria-label={`镜头 ${index + 1} 时长`}
                    className="w-5 border-0 bg-transparent p-0 text-center text-xs tabular-nums outline-none"
                    onChange={(event) =>
                      updateShot(shot.id, {
                        seconds: clamp(Number(event.target.value) || 1, 1, DURATION_MAX),
                      })
                    }
                  />
                  s
                </label>
              </div>
              <button
                type="button"
                aria-label={`删除镜头 ${index + 1}`}
                disabled={shots.length <= 1}
                className="grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--text-muted)] hover:text-[color:var(--danger-text)] disabled:cursor-not-allowed disabled:opacity-40"
                onClick={() => removeShot(shot.id)}
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </div>
            <textarea
              value={shot.text}
              rows={2}
              placeholder="请描述镜头信息，如：谁在哪、发生了什么、如何运镜"
              className="min-h-[52px] w-full resize-none border-0 bg-transparent p-0 text-[13px] leading-5 text-[color:var(--wb-text)] outline-none placeholder:text-[color:var(--text-muted)]"
              onChange={(event) => updateShot(shot.id, { text: event.target.value })}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        className="inline-flex h-8 cursor-pointer items-center gap-1 justify-self-start rounded-full border-0 bg-[var(--surface)] px-3 text-xs text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]"
        onClick={addShot}
      >
        <Plus size={13} aria-hidden />
        镜头
      </button>
    </div>
  );
}
