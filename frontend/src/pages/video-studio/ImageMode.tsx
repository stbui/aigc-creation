import { useState } from 'react';
import { ArrowRight, Camera, ChevronDown, Info, LayoutTemplate, Play, RotateCcw, Sparkles } from 'lucide-react';

import { CameraModal } from './CameraModal';
import { PromptLibraryModal } from './PromptLibraryModal';
import { SubjectGalleryDialog } from './SubjectGalleryDialog';
import { cn } from './components';
import {
  DEFAULT_CAMERA,
  ENGINE_DEMO_LABEL,
  ENGINE_DESC,
  ENGINE_TITLE,
  RATIO_OPTIONS,
  type CameraState,
  type PromptTemplate,
} from './constants';
import { useApp } from './hooks';
import {
  Chip,
  HistoryTile,
  IconBtn,
  LocalUpload,
  ModelCard,
  SubjectStrip,
  useLocalUploads,
  type ModeWorkbenchProps,
} from './modeShared';

export function ImageMode({ subjects, subjectId, onSubjectSelect, onCreateSubject, onHistoryClick }: ModeWorkbenchProps) {
  const { message } = useApp();
  const [engineCollapsed, setEngineCollapsed] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [refMode, setRefMode] = useState('主体一致性');
  const [prompt, setPrompt] = useState('');
  const selectSubject = (id: string | null) => {
    onSubjectSelect(id);
    const subject = subjects.find((item) => item.id === id);
    if (subject?.type === '我的主体' && subject.desc) setPrompt(subject.desc);
  };
  const [polishError, setPolishError] = useState<string | null>(null);
  const [resolution, setResolution] = useState('1K');
  const [ratio, setRatio] = useState('16:9');
  const [count, setCount] = useState(1);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [promptLibraryOpen, setPromptLibraryOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);
  const [myTemplates, setMyTemplates] = useState<PromptTemplate[]>([]);
  const upload = useLocalUploads('image/*', 'image');
  const modes = ['主体一致性', '电商主图', '风格变换', '构图重绘'];

  const handlePolish = () => {
    if (!prompt.trim()) {
      setPolishError('请先输入画面内容，再点击提示词润色。');
      return;
    }
    setPolishError(null);
    onHistoryClick();
  };

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-1 max-[900px]:h-auto max-[900px]:overflow-visible" aria-label="图片生成工作台">
      {/* 引擎卡 */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-0 py-0.5 text-xs font-medium text-[color:var(--text-body)] hover:text-[color:var(--brand)]"
            onClick={() => setPromptLibraryOpen(true)}
          >
            <Info size={14} aria-hidden />
            使用指南
            <ArrowRight size={13} aria-hidden />
          </button>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-0 py-0.5 text-xs text-[color:var(--text-muted)] hover:text-[color:var(--text-body)]"
            aria-expanded={!engineCollapsed}
            onClick={() => setEngineCollapsed((value) => !value)}
          >
            {engineCollapsed ? '展开' : '收起'}
            <ChevronDown size={13} className={engineCollapsed ? '' : 'rotate-180'} aria-hidden />
          </button>
        </div>
        <div className="mt-2 grid gap-1">
          <strong className="text-[16px] leading-6 font-bold text-[color:var(--wb-text)]">{ENGINE_TITLE}</strong>
          {!engineCollapsed && <p className="m-0 text-xs leading-4 text-[color:var(--text-desc)]">{ENGINE_DESC}</p>}
        </div>
        {!engineCollapsed && (
          <button
            type="button"
            className="relative mt-3 flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-soft)] px-3 py-3 text-left text-xs font-medium text-[color:var(--on-brand)] hover:border-[var(--brand-light)]"
            onClick={() => document.getElementById('video-template-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            <img src="/video-studio/engine/hero.webp" alt="" className="absolute inset-0 size-full object-cover" aria-hidden />
            <span className="absolute inset-0 bg-[linear-gradient(90deg,var(--media-overlay-bg),transparent_80%)]" aria-hidden />
            <span className="relative z-1 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-[color:var(--on-brand)]">
              <Play size={10} aria-hidden />
            </span>
            <span className="relative z-1 truncate">{ENGINE_DEMO_LABEL}</span>
          </button>
        )}
      </div>

      <ModelCard
        name="Fantas V2"
        badge="NEW"
        desc="适合：Fantas V2 用文字出清晰商品图和海报，并按用途自选清晰度。推荐：试稿用 1K，主图用 2K，印刷或大图用 4K。"
      />

      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <SubjectStrip
          subjects={subjects}
          subjectId={subjectId}
          onSubjectSelect={selectSubject}
          onCreateSubject={onCreateSubject}
          onOpenGallery={() => setGalleryOpen(true)}
        />

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {modes.map((mode) => (
            <Chip key={mode} active={refMode === mode} onClick={() => setRefMode(mode)}>
              {mode}
            </Chip>
          ))}
          <button
            type="button"
            className="ml-auto inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-1 py-1 text-xs text-[color:var(--text-desc)] hover:text-[color:var(--brand)]"
            onClick={() => {
              setRefMode('主体一致性');
              setPrompt('');
              upload.clear();
            }}
          >
            <RotateCcw size={12} aria-hidden />
            重置
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <LocalUpload label="参考图" accept="image/*" files={upload.files} onFiles={upload.addFiles} onRemove={upload.remove} />
          <HistoryTile onClick={onHistoryClick} />
        </div>

        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
          <div className="relative">
            <textarea
              aria-label="提示词"
              value={prompt}
              maxLength={5000}
              rows={7}
              placeholder="描述画面内容、构图光影，支持拖拽/粘贴参考图并输入 @ 调用..."
              className="box-border min-h-[170px] w-full resize-none rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-3 py-2.5 font-[inherit] text-[13px] leading-5 text-[color:var(--wb-text)] outline-none placeholder:text-[color:var(--text-muted)] focus:border-[var(--brand-light)]"
              onChange={(event) => {
                setPrompt(event.target.value);
                if (polishError) setPolishError(null);
              }}
            />
            <span className="pointer-events-none absolute right-2.5 bottom-2 text-[11px] text-[color:var(--text-muted)] tabular-nums">
              {prompt.length} / 5000
            </span>
          </div>
          {polishError && <p className="m-0 mt-1.5 text-xs text-[color:var(--danger-text)]" role="alert">{polishError}</p>}
          <div className="mt-2 flex justify-end gap-1">
            <IconBtn label="预制提示词模板库" onClick={() => setPromptLibraryOpen(true)}>
              <LayoutTemplate size={16} aria-hidden />
            </IconBtn>
            <IconBtn label="运镜控制" onClick={() => setCameraOpen(true)}>
              <Camera size={16} aria-hidden />
            </IconBtn>
            <IconBtn label="提示词润色" onClick={handlePolish}>
              <Sparkles size={16} aria-hidden />
            </IconBtn>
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
              <div className="absolute bottom-full left-0 z-30 mb-2 grid w-[260px] gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-3)]">
                <div className="grid gap-1.5">
                  <strong className="text-xs text-[color:var(--text-desc)]">生成清晰度</strong>
                  <div className="flex gap-1.5">
                    {['1K', '2K', '4K'].map((option) => (
                      <button key={option} type="button" aria-pressed={resolution === option} className={cn('h-7 cursor-pointer rounded-[var(--radius-control)] border px-2.5 text-xs', resolution === option ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]' : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)]')} onClick={() => setResolution(option)}>{option}</button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <strong className="text-xs text-[color:var(--text-desc)]">画面比例</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {RATIO_OPTIONS.map((option) => (
                      <button key={option} type="button" aria-pressed={ratio === option} className={cn('h-7 cursor-pointer rounded-[var(--radius-control)] border px-2 text-xs', ratio === option ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]' : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)]')} onClick={() => setRatio(option)}>{option}</button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <strong className="text-xs text-[color:var(--text-desc)]">生成数量</strong>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((option) => (
                      <button key={option} type="button" aria-pressed={count === option} className={cn('h-7 w-8 cursor-pointer rounded-[var(--radius-control)] border text-xs', count === option ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]' : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)]')} onClick={() => setCount(option)}>{option}</button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
          <button
            type="button"
            aria-expanded={paramsOpen}
            className="relative z-30 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[color:var(--text-body)] hover:border-[var(--border-hover)]"
            onClick={() => setParamsOpen((value) => !value)}
          >
            {resolution} · {ratio} · {count}
            <ChevronDown size={13} aria-hidden />
          </button>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" aria-label="会员同规格仅需 27 积分" className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border-0 bg-[var(--wb-text)] px-3.5 text-xs font-semibold text-[color:var(--card-bg)]">会员 <Sparkles size={12} aria-hidden /> 27</button>
            <button
              type="button"
              className="inline-flex h-9 min-w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 bg-[var(--wb-text)] px-5 text-xs font-bold text-[color:var(--card-bg)]"
              onClick={onHistoryClick}
            >
              生成 <span className="tabular-nums opacity-80">32</span>
            </button>
          </div>
        </div>
      </div>

      <SubjectGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        subjects={subjects}
        selectedId={subjectId}
        onSelect={selectSubject}
        onCreate={() => {
          setGalleryOpen(false);
          onCreateSubject();
        }}
      />
      <PromptLibraryModal
        open={promptLibraryOpen}
        onOpenChange={setPromptLibraryOpen}
        prompt={prompt}
        myTemplates={myTemplates}
        onAddManual={(title, desc) => {
          setMyTemplates((prev) => [{ id: `my-${Date.now()}`, category: '我的模板', title, desc, prompt: desc || title }, ...prev]);
          message.success('已保存模板');
        }}
        onInsert={(template) => {
          setPrompt((template.prompt || template.desc || template.title).trim().slice(0, 5000));
          setPromptLibraryOpen(false);
          setPolishError(null);
          message.success('已填入提示词模板');
        }}
      />
      <CameraModal
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        camera={camera}
        onChange={setCamera}
        onReset={() => setCamera(DEFAULT_CAMERA)}
        onSave={() => {
          setCameraOpen(false);
          message.success('摄影机控制已保存（静态演示）');
        }}
      />
    </section>
  );
}

