import { useState } from 'react';
import { ChevronDown, Info, Mic, Sparkles } from 'lucide-react';

import { Textarea } from './components';
import { useApp } from './hooks';
import { LocalUpload, ModelCard, useLocalUploads, type ModeWorkbenchProps } from './modeShared';

export function DigitalHumanMode({ onHistoryClick }: ModeWorkbenchProps) {
  const { message } = useApp();
  const [prompt, setPrompt] = useState('');
  const imageUpload = useLocalUploads('image/*', 'image');
  const audioUpload = useLocalUploads('audio/*', 'audio');

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-1 max-[900px]:h-auto max-[900px]:overflow-visible" aria-label="数字人工作台">
      <ModelCard
        name="OmniHuman 2.0"
        badge="NEW"
        desc="适合：电商人物长时间口播与带货介绍视频。推荐：OmniHuman 2.0 连接 1 张人物图与 4–300 秒音频（720P）即可生成自然口播。"
      />
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="flex gap-2">
          <LocalUpload
            label="添加 数字人人物图"
            accept="image/*"
            files={imageUpload.files}
            onFiles={imageUpload.addFiles}
            onRemove={imageUpload.remove}
          />
          <LocalUpload
            label="添加 配音 / 音频"
            accept="audio/*"
            files={audioUpload.files}
            onFiles={audioUpload.addFiles}
            onRemove={audioUpload.remove}
            icon={<Mic size={20} className="text-[color:var(--text-muted)]" aria-hidden />}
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

        <div className="relative mt-3">
          <Textarea
            value={prompt}
            aria-label="提示词"
            maxLength={300}
            rows={5}
            placeholder="描述人物说话语气、表情动作或镜头景别..."
            className="min-h-[130px] resize-none bg-[var(--surface)] text-xs leading-5"
            onChange={(event) => setPrompt(event.target.value.slice(0, 300))}
          />
          <span className="pointer-events-none absolute right-2.5 bottom-2 text-[11px] text-[color:var(--text-muted)] tabular-nums">
            {prompt.length} / 300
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
            <button type="button" aria-label="会员同规格仅需 70 积分" className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border-0 bg-[var(--wb-text)] px-3.5 text-xs font-semibold text-[color:var(--card-bg)]">
              会员 <Sparkles size={12} aria-hidden /> 70
            </button>
            <button
              type="button"
              className="inline-flex h-9 min-w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 bg-[var(--wb-text)] px-5 text-xs font-bold text-[color:var(--card-bg)]"
              onClick={onHistoryClick}
            >
              生成 <span className="tabular-nums opacity-80">77</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

