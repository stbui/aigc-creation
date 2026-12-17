import { useState } from 'react';
import { ChevronDown, Film, Info, Sparkles } from 'lucide-react';

import { Textarea, cn } from './components';
import { useApp } from './hooks';
import { LocalUpload, ModelCard, useLocalUploads, type ModeWorkbenchProps } from './modeShared';

export function ActionMode({ onHistoryClick }: ModeWorkbenchProps) {
  const { message } = useApp();
  const [orientation, setOrientation] = useState('人物朝向与视频一致');
  const [prompt, setPrompt] = useState('');
  const videoUpload = useLocalUploads('video/*', 'video');
  const imageUpload = useLocalUploads('image/*', 'image');

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-1 max-[900px]:h-auto max-[900px]:overflow-visible" aria-label="动作控制工作台">
      <ModelCard
        name="Kling 3.0"
        badge="NEW"
        desc="适合：高表现力文生视频与人物动作迁移。推荐：Kling 3.0 支持 3–15 秒文生视频，并支持动作控制模式。"
      />
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="flex gap-2">
          <LocalUpload
            label="添加 要模仿人物动作的视频"
            accept="video/*"
            files={videoUpload.files}
            onFiles={videoUpload.addFiles}
            onRemove={videoUpload.remove}
            icon={<Film size={20} className="text-[color:var(--text-muted)]" aria-hidden />}
          />
          <LocalUpload
            label="添加 人物图"
            accept="image/*"
            files={imageUpload.files}
            onFiles={imageUpload.addFiles}
            onRemove={imageUpload.remove}
          />
        </div>
        <div className="mt-2 flex justify-center gap-6 text-xs">
          <button type="button" className="cursor-pointer border-0 bg-transparent text-[color:var(--text-desc)] hover:text-[color:var(--brand)]" onClick={onHistoryClick}>
            历史创作
          </button>
          <button type="button" className="cursor-pointer border-0 bg-transparent text-[color:var(--text-desc)] hover:text-[color:var(--brand)]" onClick={onHistoryClick}>
            历史创作
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-[var(--radius-control)] bg-[var(--surface)] p-1">
          {['人物朝向与视频一致', '人物朝向与图片一致'].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={orientation === option}
              className={cn(
                'h-9 cursor-pointer rounded-[var(--radius-control)] border-0 text-xs font-medium transition-colors',
                orientation === option
                  ? 'bg-[var(--wb-text)] text-[color:var(--card-bg)]'
                  : 'bg-transparent text-[color:var(--text-body)]',
              )}
              onClick={() => setOrientation(option)}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="relative mt-3">
          <Textarea
            value={prompt}
            aria-label="提示词"
            maxLength={2500}
            rows={6}
            placeholder="可选：补充背景氛围、人物神态或运镜要求..."
            className="min-h-[150px] resize-none bg-[var(--surface)] text-xs leading-5"
            onChange={(event) => setPrompt(event.target.value.slice(0, 2500))}
          />
          <span className="pointer-events-none absolute right-2.5 bottom-2 text-[11px] text-[color:var(--text-muted)] tabular-nums">
            {prompt.length} / 2500
          </span>
        </div>

        <p className="m-0 mt-2 flex items-center gap-1 text-[11px] leading-4 text-[color:var(--text-desc)]">
          <Info size={12} aria-hidden />
          内容由AI生成，请遵守平台规范合理使用
        </p>

        <div className="mt-2.5 flex items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[color:var(--text-body)]">
            720p · 1
            <ChevronDown size={13} aria-hidden />
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" aria-label="会员同规格仅需 113 积分" className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border-0 bg-[var(--wb-text)] px-3.5 text-xs font-semibold text-[color:var(--card-bg)]">
              会员 <Sparkles size={12} aria-hidden /> 113
            </button>
            <button
              type="button"
              className="inline-flex h-9 min-w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 bg-[var(--wb-text)] px-5 text-xs font-bold text-[color:var(--card-bg)]"
              onClick={onHistoryClick}
            >
              生成 <span className="tabular-nums opacity-80">125</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

