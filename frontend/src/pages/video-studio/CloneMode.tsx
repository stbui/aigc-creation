import { useRef, useState } from 'react';
import { ChevronDown, Info, Upload } from 'lucide-react';

import { ParamsPopover } from './ParamsPopover';
import { Input, Textarea, cn } from './components';
import { DEFAULT_PARAMS, type WorkbenchParams } from './constants';
import { useApp } from './hooks';
import {
  Chip,
  HistoryTile,
  LocalUpload,
  ModelCard,
  useLocalUploads,
  type ModeWorkbenchProps,
} from './modeShared';

export function CloneMode({ onHistoryClick, onOpenCloneWorkbench }: ModeWorkbenchProps) {
  const { message } = useApp();
  const [replaceMode, setReplaceMode] = useState('替换产品');
  const [target, setTarget] = useState('');
  const [extra, setExtra] = useState('');
  const [prompt, setPrompt] = useState('');
  const [params, setParams] = useState<WorkbenchParams>(DEFAULT_PARAMS);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [audioSync, setAudioSync] = useState(true);
  const videoUpload = useLocalUploads('video/mp4,video/quicktime,video/*', 'video');
  const imageUpload = useLocalUploads('image/*', 'image');
  const footerVideoRef = useRef<HTMLInputElement>(null);
  const replaceModes = ['替换产品', '替换人物', '人货同换', '换场景'];
  const examples = ['深度变装', '国风茶礼', '江南旗袍'];

  const stepTitle = (num: string, text: string) => (
    <div className="flex items-center gap-2">
      <span className="grid size-4 place-items-center rounded-full bg-[var(--wb-text)] text-[10px] font-bold text-[color:var(--card-bg)]">{num}</span>
      <strong className="text-xs font-semibold text-[color:var(--wb-text)]">{text}</strong>
    </div>
  );

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-1 max-[900px]:h-auto max-[900px]:overflow-visible" aria-label="视频复刻工作台">
      <ModelCard
        name="Seedance 2.5"
        badge="NEW"
        desc="目标复刻生成模型 · 适合：素材多、片子更长、还要用音频带动画面的带货片。推荐：多图多视频加配乐驱动，出最长 30 秒带音效产品视频，此档到 720P。"
      />
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="grid gap-3">
          <div className="grid gap-2">
            {stepTitle('1', '替换方式')}
            <div className="flex flex-wrap gap-1.5">
              {replaceModes.map((mode) => (
                <Chip key={mode} active={replaceMode === mode} onClick={() => setReplaceMode(mode)}>
                  {mode}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            {stepTitle('2', '原视频')}
            <div className="flex gap-2">
              <LocalUpload
                label="上传原视频"
                sub="MP4 / MOV"
                accept="video/mp4,video/quicktime,video/*"
                files={videoUpload.files}
                onFiles={videoUpload.addFiles}
                onRemove={videoUpload.remove}
                icon={<Upload size={20} className="text-[color:var(--text-muted)]" aria-hidden />}
              />
              <HistoryTile onClick={onHistoryClick} />
            </div>
          </div>

          <div className="grid gap-2">
            {stepTitle('3', '替换素材')}
            <div className="flex gap-2">
              <LocalUpload
                label="产品图"
                accept="image/*"
                files={imageUpload.files}
                onFiles={imageUpload.addFiles}
                onRemove={imageUpload.remove}
              />
              <HistoryTile onClick={onHistoryClick} />
            </div>
          </div>

          <div className="grid gap-2">
            {stepTitle('4', '补充要求')}
            <Input
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder="要替换的原片物品（如：桌上茶罐、手中饮品瓶）"
              aria-label="指明原片待替换对象"
              className="h-9 text-xs"
            />
            <Input
              value={extra}
              onChange={(event) => setExtra(event.target.value)}
              placeholder="补充要求（可选）：如背景更明亮、口播语速舒缓..."
              aria-label="补充复刻要求"
              className="h-9 text-xs"
            />
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[color:var(--text-desc)]">
              <span>快试示例：</span>
              {examples.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="cursor-pointer rounded-[var(--radius-tag)] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[color:var(--text-body)] hover:border-[var(--brand-light)] hover:text-[color:var(--brand)]"
                  onClick={() => setExtra(`参考「${name}」示例风格复刻`)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Textarea
              value={prompt}
              aria-label="复刻提示词"
              maxLength={5000}
              rows={4}
              placeholder="输入复刻提示词或补充说明..."
              className="min-h-[110px] resize-none bg-[var(--surface)] text-xs leading-5"
              onChange={(event) => setPrompt(event.target.value.slice(0, 5000))}
            />
            <span className="pointer-events-none absolute right-2.5 bottom-2 text-[11px] text-[color:var(--text-muted)] tabular-nums">
              {prompt.length} / 5000
            </span>
          </div>
        </div>

        <p className="m-0 mt-2 flex items-center gap-1 text-[11px] leading-4 text-[color:var(--text-desc)]">
          <Info size={12} aria-hidden />
          内容由AI生成，请遵守平台规范合理使用
        </p>

        <div className="relative mt-2.5 flex items-center gap-2">
          {paramsOpen && (
            <>
              <div className="fixed inset-0 z-20 cursor-default" aria-hidden onClick={() => setParamsOpen(false)} />
              <ParamsPopover params={params} onChange={setParams} />
            </>
          )}
          <button
            type="button"
            aria-expanded={paramsOpen}
            className="relative z-30 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[color:var(--text-body)]"
            onClick={() => setParamsOpen((value) => !value)}
          >
            {params.resolution} · {params.duration}s · {params.ratio} · {params.count}
            <ChevronDown size={13} aria-hidden />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={audioSync}
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-xs font-medium',
              audioSync ? 'bg-[var(--brand-bg)] text-[color:var(--brand-hover)]' : 'bg-[var(--surface)] text-[color:var(--text-desc)]',
            )}
            onClick={() => setAudioSync((value) => !value)}
          >
            <span className={cn('inline-flex h-4 w-7 shrink-0 items-center rounded-full px-0.5', audioSync ? 'justify-end bg-[var(--brand)]' : 'justify-start bg-[var(--border)]')} aria-hidden>
              <i className="block size-3 rounded-full bg-[var(--card-bg)]" />
            </span>
            音画同步
          </button>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 bg-[var(--wb-text)] px-4 text-xs font-semibold text-[color:var(--card-bg)]"
              onClick={() => footerVideoRef.current?.click()}
            >
              上传原视频
            </button>
            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[color:var(--wb-text)]"
              onClick={onOpenCloneWorkbench}
            >
              复刻工作台
            </button>
          </div>
          <input
            ref={footerVideoRef}
            type="file"
            accept="video/mp4,video/quicktime,video/*"
            className="hidden"
            aria-label="上传原视频（底部）"
            onChange={(event) => {
              if (event.target.files?.length) {
                videoUpload.addFiles(event.target.files);
                message.success('已选择原视频（静态演示）');
              }
              event.target.value = '';
            }}
          />
        </div>
      </div>
    </section>
  );
}

