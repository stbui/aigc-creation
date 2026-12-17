import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronRight,
  Film,
  ImagePlus,
  Info,
  LayoutGrid,
  Lightbulb,
  LoaderCircle,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  cn,
} from './components';
import { ModelPanel } from './ModelPanel';
import { ParamsPopover } from './ParamsPopover';
import { StoryboardEditor } from './StoryboardEditor';
import { SubjectGalleryDialog } from './SubjectGalleryDialog';
import {
  ENGINE_DEMO_LABEL,
  ENGINE_DESC,
  ENGINE_TITLE,
  MODEL_TIERS,
  QUICK_COMMANDS,
  type ModelListItem,
  type ReferenceMode,
  type StoryboardShot,
  type SubjectPreset,
  type TierKey,
  type WorkbenchParams,
} from './constants';

import { currentMode, paramsSummary, visibleModes } from './utils';

export interface UploadItem {
  id: string;
  name: string;
  url: string;
  kind: 'image' | 'video';
}

interface WorkbenchProps {
  tierKey: TierKey;
  onTierChange: (key: TierKey) => void;
  modelPanelOpen: boolean;
  onToggleModelPanel: () => void;
  onCloseModelPanel: () => void;
  modelSearch: string;
  onModelSearch: (value: string) => void;
  selectedModelName: string | null;
  onSelectModel: (item: ModelListItem) => void;
  subjects: readonly SubjectPreset[];
  subjectId: string | null;
  onSubjectSelect: (id: string | null) => void;
  onCreateSubject: (name: string) => void;
  referenceMode: string;
  onReferenceModeChange: (id: string) => void;
  onResetReference: () => void;
  uploads: readonly UploadItem[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveUpload: (id: string) => void;
  onHistoryClick: () => void;
  prompt: string;
  promptMax: number;
  onPromptChange: (value: string) => void;
  smartStoryboard: boolean;
  onToggleSmartStoryboard: () => void;
  customStoryboardOpen: boolean;
  onOpenStoryboard: () => void;
  onCloseStoryboard: () => void;
  shots: StoryboardShot[];
  onShotsChange: (shots: StoryboardShot[]) => void;
  onOpenPromptLibrary: () => void;
  onOpenCamera: () => void;
  onPolish: () => void;
  polishError: string | null;
  params: WorkbenchParams;
  onParamsChange: (next: WorkbenchParams) => void;
  paramsOpen: boolean;
  onToggleParams: () => void;
  onCloseParams: () => void;
  audioSync: boolean;
  onToggleAudioSync: () => void;
  generating: boolean;
  onGenerate: () => void;
  onMembershipClick: () => void;
  onBrowseTemplates: () => void;
}

/**
 * 中间生成工作台（参考页静态交互复刻）。
 *
 * 引擎介绍卡 / 模型卡与模型面板 / 创建主体 / 参考模式 / 素材上传 /
 * 提示词与自定义分镜 / 生成参数浮层 / 音画同步 / 会员价与生成按钮。
 * 全部交互为本地状态驱动，不依赖后端。
 */
export function Workbench(props: WorkbenchProps) {
  const {
    tierKey,
    onTierChange,
    modelPanelOpen,
    onToggleModelPanel,
    onCloseModelPanel,
    modelSearch,
    onModelSearch,
    selectedModelName,
    onSelectModel,
    subjects,
    subjectId,
    onSubjectSelect,
    onCreateSubject,
    referenceMode,
    onReferenceModeChange,
    onResetReference,
    uploads,
    onAddFiles,
    onRemoveUpload,
    onHistoryClick,
    prompt,
    promptMax,
    onPromptChange,
    smartStoryboard,
    onToggleSmartStoryboard,
    customStoryboardOpen,
    onOpenStoryboard,
    onCloseStoryboard,
    shots,
    onShotsChange,
    onOpenPromptLibrary,
    onOpenCamera,
    onPolish,
    polishError,
    params,
    onParamsChange,
    paramsOpen,
    onToggleParams,
    onCloseParams,
    audioSync,
    onToggleAudioSync,
    generating,
    onGenerate,
    onMembershipClick,
    onBrowseTemplates,
  } = props;


  const tier = MODEL_TIERS[tierKey];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const [engineCollapsed, setEngineCollapsed] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [mentionOpen, setMentionOpen] = useState(false);

  const modelName = tier.modelName;
  const modelDesc = tier.desc;

  const modes = visibleModes(tier.extraModeIds);
  const refMode = currentMode(referenceMode);
  const totalPrice = tier.price * params.count;
  const totalMemberPrice = tier.memberPrice * params.count;

  const submitCreateSubject = () => {
    const name = newSubjectName.trim();
    if (!name) return;
    onCreateSubject(name);
    setNewSubjectName('');
    setCreateOpen(false);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files?.length) onAddFiles(event.dataTransfer.files);
  };

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col"
      aria-label="视频生成工作台"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 vs-scroll overflow-y-auto max-[900px]:overflow-visible">
      {/* ── 引擎介绍卡 ── */}
      <div className="shrink-0 rounded-[16px] bg-[var(--surface-soft)] px-3 py-[10px]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-0 py-0.5 text-[12.5px] font-medium text-[color:var(--text-body)] hover:text-[color:var(--text-strong)]"
            onClick={onOpenPromptLibrary}
          >
            <Info size={14} aria-hidden />
            {engineCollapsed ? 'Omni 使用指南 & 模板库' : '使用指南'}
            <ArrowRight size={13} aria-hidden />
          </button>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-0 py-0.5 text-[12.5px] text-[color:var(--text-muted)] hover:text-[color:var(--text-strong)]"
            aria-expanded={!engineCollapsed}
            onClick={() => setEngineCollapsed((value) => !value)}
          >
            {engineCollapsed ? '展开' : '收起'}
            <ChevronDown
              size={14}
              className={engineCollapsed ? 'transition-transform' : 'rotate-180 transition-transform'}
              aria-hidden
            />
          </button>
        </div>
        {!engineCollapsed && (
          <div className="mt-1 grid gap-0.5">
            <strong className="text-[16px] leading-6 font-bold text-[color:var(--wb-text)]">
              {ENGINE_TITLE}
            </strong>
            <p className="m-0 text-[12.5px] leading-[18px] text-[color:var(--text-desc)]">{ENGINE_DESC}</p>
          </div>
        )}
        {!engineCollapsed && (
          <button
            type="button"
            className="relative mt-2 block h-[98px] w-full cursor-pointer overflow-hidden rounded-[14px] border-0 p-0 text-left"
            onClick={onBrowseTemplates}
          >
            <img
              src="/video-studio/engine/hero.webp"
              alt=""
              className="absolute inset-0 size-full object-cover"
              aria-hidden
            />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,var(--media-overlay-bg))]" aria-hidden />
            <span className="absolute bottom-0 left-0 flex items-center gap-1.5 px-3 pb-2.5 text-xs font-medium text-[color:var(--on-brand)]">
              <Play size={12} aria-hidden />
              {ENGINE_DEMO_LABEL}
            </span>
          </button>
        )}
      </div>

      {/* ── 模型卡 ── */}
      <div className="relative">
        <button
          type="button"
          aria-expanded={modelPanelOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-2.5 text-left transition-colors hover:border-[var(--border-hover)]"
          onClick={onToggleModelPanel}
        >
          <img src="/video-studio/doubao-color.svg" alt="" className="size-9 rounded-xl bg-[var(--card-bg)] p-1.5" />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <strong className="truncate text-[15px] leading-5 font-semibold text-[color:var(--wb-text)]">
              {modelName}
            </strong>
            <span className="line-clamp-1 text-xs leading-[18px] text-[color:var(--text-desc)]">
              {modelDesc}
            </span>
          </span>
          <ChevronDown
            size={16}
            className={cn(
              'shrink-0 text-[color:var(--text-muted)] transition-transform',
              modelPanelOpen && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
        {modelPanelOpen && (
          <ModelPanel
            tierKey={tierKey}
            onTierSelect={onTierChange}
            search={modelSearch}
            onSearch={onModelSearch}
            onSelectModel={onSelectModel}
            onClose={onCloseModelPanel}
            selectedModelName={selectedModelName}
          />
        )}
      </div>

      {/* ── 创建主体 ── */}
      <div className="shrink-0">
        {/* 创建主体 */}
        <div className="vs-subjects flex gap-0.5 overflow-x-auto" aria-label="创建主体">
          <button
            type="button"
            className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
            onClick={() => setCreateOpen(true)}
          >
            <span className="grid size-10 place-items-center rounded-full border border-dashed border-[var(--border-hover)] bg-[var(--surface)] text-[color:var(--text-desc)]">
              <Plus size={16} aria-hidden />
            </span>
            <span className="truncate text-[11px] leading-4 text-[color:var(--text-body)]">创建主体</span>
          </button>
          {subjects.map((subject) => {
            const active = subjectId === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={active}
                className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
                onClick={() => onSubjectSelect(active ? null : subject.id)}
              >
                <img
                  src={subject.cover}
                  alt=""
                  className={cn(
                    'size-10 rounded-full border-2 object-cover',
                    active ? 'border-[var(--brand)]' : 'border-transparent',
                  )}
                  loading="lazy"
                />
                <span
                  className={cn(
                    'w-full truncate text-center text-[11px] leading-4',
                    active
                      ? 'font-semibold text-[color:var(--brand-hover)]'
                      : 'text-[color:var(--text-body)]',
                  )}
                >
                  {subject.name}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
            aria-label="全部主体"
            onClick={() => setGalleryOpen(true)}
          >
            <span className="grid size-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[color:var(--text-body)]">
              <LayoutGrid size={16} aria-hidden />
            </span>
            <span className="text-[11px] leading-4 text-[color:var(--text-body)]">全部</span>
          </button>
        </div>
      </div>

      {/* ── 合成卡：参考模式 / 上传 / 提示词 / 工具条 ── */}
      <div className="flex flex-col shrink-0 gap-2 min-[901px]:grow rounded-[16px] border border-[var(--border-soft)] bg-[var(--surface-soft)] px-3 py-[10px]">
        {/* 快捷指令 + 参考模式（第一排为快捷提示词注入，第二排为真实参考模式） */}
        <div className="grid min-w-0 grid-cols-1 gap-2">
          <div className="flex min-h-[32px] items-center gap-1 pb-1">
            <div className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {QUICK_COMMANDS.map((command) => (
                <button
                  key={command.id}
                  type="button"
                  className="inline-flex h-[29px] cursor-pointer items-center rounded-full border-0 bg-[var(--surface)] px-2.5 text-xs font-medium whitespace-nowrap text-[color:var(--wb-text)] hover:bg-[var(--border)]"
                  onClick={() => onPromptChange(command.prompt)}
                >
                  {command.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ml-auto inline-flex h-[27px] shrink-0 cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-2 text-xs text-[color:var(--text-muted)] hover:text-[color:var(--wb-text)]"
              onClick={onResetReference}
            >
              <RotateCcw size={12} aria-hidden />
              重置
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {modes.map((mode) => (
              <ModeButton
                key={mode.id}
                mode={mode}
                active={referenceMode === mode.id}
                onClick={() => onReferenceModeChange(mode.id)}
              />
            ))}
          </div>
        </div>

        {/* 上传区 */}
        <div onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
          {referenceMode === 'first-last' ? (
            <div className="flex gap-2.5">
              {uploads.map((item) => (
                <div
                  key={item.id}
                  className="relative h-[104px] w-[158px] shrink-0 overflow-hidden rounded-[12px] bg-[var(--surface)]"
                >
                  {item.kind === 'image' ? (
                    <img src={item.url} alt={item.name} className="size-full object-cover" />
                  ) : (
                    <video src={item.url} muted className="size-full object-cover" />
                  )}
                  <button
                    type="button"
                    aria-label={`移除 ${item.name}`}
                    className="absolute top-1.5 right-1.5 grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
                    onClick={() => onRemoveUpload(item.id)}
                  >
                    <X size={11} aria-hidden />
                  </button>
                </div>
              ))}
              <div className="grid h-[104px] w-[158px] shrink-0 content-center justify-items-center gap-2 rounded-[12px] bg-[var(--surface)] px-2 text-center">
                <button
                  type="button"
                  className="grid cursor-pointer justify-items-center gap-1.5 border-0 bg-transparent p-0 text-[color:var(--text-body)]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={20} aria-hidden />
                  <span className="text-[12.5px] leading-4 font-medium">{refMode.addLabel}</span>
                </button>
                <button
                  type="button"
                  className="cursor-pointer rounded-[7px] border-0 bg-[var(--card-bg)] px-3 py-[5px] text-[11.5px] font-medium text-[color:var(--text-body)] shadow-[var(--shadow-1)] hover:text-[color:var(--brand)]"
                  onClick={onHistoryClick}
                >
                  历史创作
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              {uploads.map((item) => (
                <div
                  key={item.id}
                  className="relative h-[70px] w-[70px] shrink-0 overflow-hidden rounded-[11px] bg-[var(--surface)]"
                >
                  {item.kind === 'image' ? (
                    <img src={item.url} alt={item.name} className="size-full object-cover" />
                  ) : (
                    <video src={item.url} muted className="size-full object-cover" />
                  )}
                  <button
                    type="button"
                    aria-label={`移除 ${item.name}`}
                    className="absolute top-1 right-1 grid size-5 cursor-pointer place-items-center rounded-full border-0 bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
                    onClick={() => onRemoveUpload(item.id)}
                  >
                    <X size={11} aria-hidden />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="grid h-[70px] w-[70px] shrink-0 cursor-pointer content-center justify-items-center gap-1.5 rounded-[11px] border-0 bg-[var(--surface)] px-1 text-[color:var(--text-body)] hover:bg-[var(--border)]"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={18} aria-hidden />
                <span className="text-[11px] leading-4 font-medium">{refMode.addLabel}</span>
              </button>
              <button
                type="button"
                className="grid h-[70px] w-[70px] shrink-0 cursor-pointer content-center justify-items-center gap-1.5 rounded-[11px] border-0 bg-[var(--surface)] px-1 text-[color:var(--text-body)] hover:bg-[var(--border)]"
                onClick={onHistoryClick}
              >
                <Film size={18} aria-hidden />
                <span className="text-[11px] leading-4 font-medium">历史创作</span>
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            aria-label="上传素材"
            onChange={(event) => {
              if (event.target.files?.length) onAddFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>

        {/* 提示词 / 分镜 */}
        {customStoryboardOpen ? (
          <StoryboardEditor shots={shots} onChange={onShotsChange} onCancel={onCloseStoryboard} />
        ) : (
          <div className="relative h-[clamp(76px,calc(100vh-801px),360px)] min-h-[76px] max-h-[360px]">
              {prompt && (
                <div
                  ref={mirrorRef}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-0 overflow-hidden px-0 py-0.5 font-[inherit] text-[14px] leading-[1.6] break-words whitespace-pre-wrap text-[color:var(--wb-text)]"
                >
                  {prompt.split(/(@(?:图|视频)\d+)/g).map((part, index) =>
                    /^@(?:图|视频)\d+$/.test(part) ? (
                      <span
                        key={index}
                        className="rounded-[3px] bg-[var(--surface)] shadow-[0_0_0_1px_var(--surface)]"
                      >
                        {part}
                      </span>
                    ) : (
                      <span key={index}>{part}</span>
                    ),
                  )}
                  {'\u200b'}
                </div>
              )}
              <textarea
                aria-label="提示词"
                value={prompt}
                maxLength={promptMax}
                rows={6}
                placeholder="用引号“”标注角色说话/唱歌内容，支持首尾帧控制、多镜头叙事；输入 @ 可调用已添加素材..."
                className="absolute inset-0 z-10 h-full w-full resize-none [scrollbar-width:none] border-0 bg-transparent px-0 py-0.5 font-[inherit] text-[14px] leading-[1.6] text-transparent caret-[color:var(--wb-text)] outline-none placeholder:text-[color:var(--text-muted)] selection:bg-[var(--brand-bg)] focus:ring-0"
                onChange={(event) => {
                  const next = event.target.value;
                  onPromptChange(next);
                  setMentionOpen(next.endsWith('@') && uploads.length > 0);
                }}
                onScroll={(event) => {
                  if (mirrorRef.current) mirrorRef.current.scrollTop = event.currentTarget.scrollTop;
                }}
                onPaste={(event) => {
                  const files = Array.from(event.clipboardData?.files ?? []);
                  if (files.length > 0) {
                    event.preventDefault();
                    onAddFiles(files);
                  }
                }}
              />
              {mentionOpen && uploads.length > 0 && (
                <div
                  className="absolute bottom-8 left-0 z-30 grid max-h-[220px] w-[220px] gap-1 overflow-y-auto rounded-[12px] border border-[var(--border)] bg-[var(--card-bg)] p-1.5 shadow-[var(--shadow-3)]"
                  role="listbox"
                  aria-label="插入素材引用"
                >
                  {uploads.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      className="flex cursor-pointer items-center gap-2 rounded-[8px] border-0 bg-transparent px-2 py-1.5 text-left text-xs text-[color:var(--wb-text)] hover:bg-[var(--surface)]"
                      onClick={() => {
                        onPromptChange(`${prompt.replace(/@\s*$/, '')}@图${index + 1} `);
                        setMentionOpen(false);
                      }}
                    >
                      {item.kind === 'image' ? (
                        <img src={item.url} alt="" className="size-7 shrink-0 rounded-[6px] object-cover" />
                      ) : (
                        <video src={item.url} muted className="size-7 shrink-0 rounded-[6px] object-cover" />
                      )}
                      <span className="truncate">@图{index + 1}</span>
                    </button>
                  ))}
                </div>
              )}
          </div>
        )}
        {polishError && (
          <p className="m-0 text-xs leading-4 text-[color:var(--danger-text)]" role="alert">
            {polishError}
          </p>
        )}
            <div className="flex h-[38px] items-center justify-end gap-2 pt-1.5">
              <div className="inline-flex h-8 items-center gap-0.5 rounded-full bg-[var(--surface)] px-[5px]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={smartStoryboard}
                  className="inline-flex h-[27px] cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-2 text-xs font-semibold text-[color:var(--wb-text)]"
                  onClick={onToggleSmartStoryboard}
                >
                  <span
                    className={cn(
                      'inline-flex h-[14px] w-6 shrink-0 items-center rounded-full px-0.5 transition-colors',
                      smartStoryboard
                        ? 'justify-end bg-[var(--text-strong)]'
                        : 'justify-start bg-[var(--border)]',
                    )}
                    aria-hidden
                  >
                    <i className="block size-2.5 rounded-full bg-[var(--card-bg)]" />
                  </span>
                  智能分镜
                </button>
                <span className="h-3.5 w-px bg-[var(--border)]" aria-hidden />
                <button
                  type="button"
                  className="inline-flex h-[27px] cursor-pointer items-center gap-0.5 rounded-full border-0 bg-transparent px-2 text-xs font-medium text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]"
                  onClick={onOpenStoryboard}
                >
                  自定义分镜
                  <ChevronRight size={13} aria-hidden />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <IconButton label="预制提示词模板库" onClick={onOpenPromptLibrary}>
                  <Lightbulb size={16} aria-hidden />
                </IconButton>
                <IconButton label="运镜控制" onClick={onOpenCamera}>
                  <Camera size={16} aria-hidden />
                </IconButton>
                <IconButton label="提示词润色" onClick={onPolish}>
                  <Sparkles size={16} aria-hidden />
                </IconButton>
              </div>
            </div>
      </div>

      {/* 合规说明 + 字数 */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-1 py-0.5 text-[11.5px] leading-[18px] text-[color:var(--text-muted)]">
        <span className="flex items-center gap-1.5">
          <Info size={12} aria-hidden />
          内容由AI生成，请遵守平台规范合理使用
        </span>
        <span className="tabular-nums">
          {prompt.length} / {promptMax}
        </span>
      </div>

      </div>

      {/* 底部操作栏（固定在左栏底部） */}
      <div className="vs-controls relative flex shrink-0 flex-wrap items-center gap-2 pt-[15px]">
        {paramsOpen && (
          <>
            <div className="fixed inset-0 z-20 cursor-default" aria-hidden onClick={onCloseParams} />
            <ParamsPopover params={params} onChange={onParamsChange} />
          </>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={paramsOpen}
            className="relative z-30 inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--surface)] px-[13px] text-[12.5px] font-medium text-[color:var(--wb-text)]"
            onClick={onToggleParams}
          >
            {paramsSummary(params)}
            <ChevronDown size={14} aria-hidden />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={audioSync}
            className={cn(
              'inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-full border-0 px-3 text-[12.5px] font-medium transition-colors',
              audioSync
                ? 'bg-[var(--text-strong)] text-[color:var(--card-bg)]'
                : 'bg-[var(--surface)] text-[color:var(--text-desc)]',
            )}
            onClick={onToggleAudioSync}
          >
            <Volume2 size={15} aria-hidden />
            音画同步
          </button>
        </div>
        <div className="relative ml-auto flex items-center">
          <button
            type="button"
            aria-label={`会员同规格仅需 ${totalMemberPrice} 积分`}
            className="absolute -top-[21px] right-0 inline-flex h-[18px] cursor-pointer items-center gap-0.5 rounded-full border border-[var(--fw-gold)] bg-[var(--text-strong)] px-[7px] text-[10px] font-bold text-[color:var(--fw-gold-bright)]"
            onClick={onMembershipClick}
          >
            会员 ✦ {totalMemberPrice}
          </button>
          <button
            type="button"
            disabled={generating}
            className="inline-flex h-[38px] min-w-[118px] cursor-pointer items-center justify-center gap-[7px] rounded-full border-0 bg-[var(--text-strong)] px-5 text-[13.5px] font-semibold text-[color:var(--card-bg)] hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            onClick={onGenerate}
          >
            {generating && <LoaderCircle size={14} className="animate-spin" aria-hidden />}
            {generating ? '生成中…' : '生成'}
            <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
              ✦ {totalPrice}
            </span>
          </button>
        </div>
      </div>

      {/* 主体与预置参考库 */}
      <SubjectGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        subjects={subjects}
        selectedId={subjectId}
        onSelect={onSubjectSelect}
        onCreate={() => {
          setGalleryOpen(false);
          setCreateOpen(true);
        }}
      />

      {/* 创建主体弹窗 */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="w-[min(420px,calc(100vw-32px))] max-w-none sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-[color:var(--wb-text)]">创建主体</DialogTitle>
            <DialogDescription className="text-xs text-[color:var(--text-desc)]">
              输入主体名称，创建后可复用为主体参考。
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newSubjectName}
            onChange={(event) => setNewSubjectName(event.target.value)}
            placeholder="主体名称"
            aria-label="主体名称"
            className="h-9 text-xs"
            onKeyDown={(event) => {
              if (event.key === 'Enter') submitCreateSubject();
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs"
              disabled={!newSubjectName.trim()}
              onClick={submitCreateSubject}
            >
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ModeButton({
  mode,
  active,
  onClick,
}: {
  mode: ReferenceMode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-[29px] cursor-pointer items-center rounded-full border-0 px-3 text-xs font-medium whitespace-nowrap transition-colors',
        active
          ? 'bg-[var(--text-strong)] text-[color:var(--card-bg)]'
          : 'bg-[var(--surface)] text-[color:var(--wb-text)] hover:bg-[var(--border)]',
      )}
      onClick={onClick}
    >
      {mode.label}
    </button>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-[var(--surface)] text-[color:var(--text-body)] hover:text-[color:var(--text-strong)]"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
