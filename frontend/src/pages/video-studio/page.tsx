import { useEffect, useRef, useState } from 'react';

import { Workbench, type UploadItem } from './Workbench';
import { ModeWorkbench } from './ModeWorkbench';
import { TemplateLibrary } from './TemplateLibrary';
import { PromptLibraryModal } from './PromptLibraryModal';
import { CameraModal } from './CameraModal';
import { MembershipDialog } from './MembershipDialog';
import { StudioFrame } from './StudioFrame';
import { CreateSubjectDialog } from './CreateSubjectDialog';

import { cn } from './components';
import {
  DEFAULT_CAMERA,
  DEFAULT_PARAMS,
  DEFAULT_REFERENCE_MODE,
  DEFAULT_WORKSPACE_TAB,
  MODEL_TIERS,
  SUBJECT_PRESETS,
  WORKSPACE_TABS,
  type CameraState,
  type CreationItem,
  type ModelListItem,
  type PromptTemplate,
  type StoryboardShot,
  type SubjectPreset,
  type TemplateCategory,
  type TierKey,
  type VideoTemplate,
  type WorkbenchParams,
  type WorkspaceTab,
} from './constants';
import {
  durationSecondsOf,
  paramsSummary,
  promptFromTemplate,
  templatePrompt,
  visibleModes,
} from './utils';
import { useApp, useAuth, useDocumentMeta } from './hooks';

/**
 * 视频生成 / 复刻工作台（静态交互 1:1 复刻页）。
 *
 * 页面所有功能均为前端本地状态驱动：模型面板、主体、参考模式、上传、
 * 提示词模板库、运镜控制、自定义分镜、参数浮层、音画同步、生成模拟、
 * 右侧 25 条预制模板与我的创作、历史创作登录提示。
 */
export function VideoStudioPage() {
  useDocumentMeta('视频生成/复刻 · 货觉AI', '用图、视频、主体创造全新动态影像');

  const { message } = useApp();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(DEFAULT_WORKSPACE_TAB);
  const [tierKey, setTierKey] = useState<TierKey>('fast');
  const [modelPanelOpen, setModelPanelOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [selectedModelName, setSelectedModelName] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<SubjectPreset[]>([...SUBJECT_PRESETS]);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [creatingSubject, setCreatingSubject] = useState(false);
  const [referenceMode, setReferenceMode] = useState(DEFAULT_REFERENCE_MODE);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [prompt, setPrompt] = useState('');
  const [polishError, setPolishError] = useState<string | null>(null);
  const [smartStoryboard, setSmartStoryboard] = useState(true);
  const [customStoryboardOpen, setCustomStoryboardOpen] = useState(false);
  const [shots, setShots] = useState<StoryboardShot[]>([
    { id: 'shot-1', seconds: 2, text: '' },
    { id: 'shot-2', seconds: 3, text: '' },
  ]);
  const [promptLibraryOpen, setPromptLibraryOpen] = useState(false);
  const [myTemplates, setMyTemplates] = useState<PromptTemplate[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);
  const [params, setParams] = useState<WorkbenchParams>(DEFAULT_PARAMS);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [audioSync, setAudioSync] = useState(true);
  const [creations] = useState<CreationItem[]>([]);
  const [libraryTab, setLibraryTab] = useState<'clone' | 'templates' | 'creations'>('templates');
  const [libraryCategory, setLibraryCategory] = useState<TemplateCategory>('全部模板');
  const { token, email, openLogin } = useAuth();
  useEffect(() => {
    setSubjects([...SUBJECT_PRESETS]);
    setSubjectId(null);
  }, [email]);
  const account = () => (token ? window.location.assign('/account') : openLogin());
  const history = () => (token ? window.location.assign('/works') : openLogin());
  const [membershipOpen, setMembershipOpen] = useState(false);
  const uploadSeq = useRef(0);
  const tier = MODEL_TIERS[tierKey];

  const clampPrompt = (value: string, max: number) => value.slice(0, max);

  const handleWorkspaceTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (tab === '视频复刻') setLibraryTab('clone');
    else if (libraryTab === 'clone') setLibraryTab('templates');
  };

  const handleTierChange = (key: TierKey) => {
    const nextTier = MODEL_TIERS[key];
    setTierKey(key);
    setSelectedModelName(null);
    setModelPanelOpen(false);
    const allowed = visibleModes(nextTier.extraModeIds).map((mode) => mode.id);
    if (!allowed.includes(referenceMode)) setReferenceMode(DEFAULT_REFERENCE_MODE);
    setPrompt((prev) => clampPrompt(prev, nextTier.promptMax));
  };

  const handleSelectModel = (item: ModelListItem) => {
    // 参考页模型行点击只做高亮/查看，不替换模型卡、不关闭面板。
    setSelectedModelName(item.name);
  };

  const handleCreateSubject = (subject: SubjectPreset) => {
    setSubjects((prev) => [subject, ...prev]);
    setCreatingSubject(false);
    message.success(`已创建主体「${subject.name}」`);
  };

  const handleAddFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const items: UploadItem[] = list.map((file) => {
      uploadSeq.current += 1;
      return {
        id: `upload-${uploadSeq.current}`,
        name: file.name,
        url: URL.createObjectURL(file),
        kind: file.type.startsWith('video/') ? 'video' : 'image',
      };
    });
    setUploads((prev) => [...prev, ...items]);
  };

  const handleRemoveUpload = (id: string) => {
    setUploads((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handlePromptChange = (value: string) => {
    setPrompt(clampPrompt(value, tier.promptMax));
    if (polishError) setPolishError(null);
  };

  const handlePolish = () => {
    if (!prompt.trim()) {
      setPolishError('请先输入画面想法，再点击提示词润色。');
      return;
    }
    setPolishError(null);
    if (!token) openLogin();
    else setPolishError('当前工作台暂未接入提示词润色服务。');
  };

  /** 参考页实测：点击生成（无论是否填写）都会唤起登录弹窗。 */
  const handleGenerate = () => {
    if (!token) openLogin();
    else message.error('当前工作台暂未接入视频生成服务。');
  };

  /**
   * 做同款（参考页实测）：替换提示词、改时长与画面比例、切参考模式；
   * 不切换模型档位（模板上的模型标签只是来源说明）。
   */
  const handleUseTemplate = (template: VideoTemplate) => {
    setActiveTab(DEFAULT_WORKSPACE_TAB);
    setLibraryTab('templates');
    setModelPanelOpen(false);

    // 参考页「做同款」会同时带入完整提示词与模板输入素材；
    // 这里使用已本地化的素材 URL，保持媒体井、@图N 引用和提示词一致。
    setUploads((previous) => {
      for (const item of previous) {
        if (item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
      }
      return Array.from({ length: template.assetCount }, (_, index): UploadItem => ({
        id: `template-${template.id}-${index + 1}`,
        name: `图${index + 1}`,
        // 个别模板的参考页仅暴露部分缩略图，保留对应素材槽位并用模板封面补位，
        // 确保 @图N、素材数量和上传井数量始终一致。
        url: template.assets[index] ?? template.cover,
        kind: 'image',
      }));
    });
    setPrompt(clampPrompt(promptFromTemplate(template), tier.promptMax));
    setReferenceMode(template.refMode);
    setParams((prev) => ({
      ...prev,
      duration: durationSecondsOf(template.duration),
      ratio: template.ratio,
    }));
    setPolishError(null);
    message.success(`已载入模板「${template.title}」及 ${template.assets.length} 张输入素材`);
  };

  const handleAddManualTemplate = (title: string, desc: string) => {
    setMyTemplates((prev) => [
      { id: `my-${Date.now()}`, category: '我的模板', title, desc, prompt: desc || title },
      ...prev,
    ]);
    message.success('已保存模板');
  };

  const handleInsertTemplate = (template: PromptTemplate) => {
    setPrompt(clampPrompt(templatePrompt(template), tier.promptMax));
    setPromptLibraryOpen(false);
    setPolishError(null);
    message.success('已填入提示词模板');
  };

  /** 参考页「保存」只保存摄影机参数，不改写输入框提示词。 */
  const handleSaveCamera = () => {
    setCameraOpen(false);
    message.success('摄影机控制已保存（静态演示）');
  };

  /** 参考页实测：重置清空提示词与主体选择，不改变当前参考模式。 */
  const handleResetReference = () => {
    setPrompt('');
    setPolishError(null);
    setSubjectId(null);
  };

  const handleBrowseTemplates = () => {
    setLibraryTab('templates');
    const library = document.getElementById('video-template-library');
    library?.querySelector('[data-template-scroll]')?.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.innerWidth <= 900) library?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <h1 className="sr-only">视频生成/复刻</h1>
      <StudioFrame
        signedIn={Boolean(token)}
        onLogin={account}
        onMembership={() => setMembershipOpen(true)}
      >
        <div data-tool-workspace className="vs-workspace">
          {/* 两栏工作区 */}
          <div className="vs-columns">
            <div className="flex min-h-0 min-w-0 flex-col">
              {/* 顶部模式页签 */}
              <div className="vs-modes" role="tablist" aria-label="创作模式">
                {WORKSPACE_TABS.map((tab) => {
                  const active = tab === activeTab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={cn(
                        'cursor-pointer border-0 bg-transparent px-0 pb-2 text-[13.5px] transition-colors',
                        active
                          ? 'font-semibold text-[color:var(--wb-text)]'
                          : 'font-medium text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
                      )}
                      onClick={() => handleWorkspaceTab(tab)}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
              <div className="min-h-0 flex-1 px-4 pt-2 pb-3">
                {activeTab === DEFAULT_WORKSPACE_TAB ? (
                  <Workbench
                    tierKey={tierKey}
                    onTierChange={handleTierChange}
                    modelPanelOpen={modelPanelOpen}
                    onToggleModelPanel={() => setModelPanelOpen((value) => !value)}
                    onCloseModelPanel={() => setModelPanelOpen(false)}
                    modelSearch={modelSearch}
                    onModelSearch={setModelSearch}
                    selectedModelName={selectedModelName}
                    onSelectModel={handleSelectModel}
                    subjects={subjects}
                    subjectId={subjectId}
                    onSubjectSelect={(id) => {
                      setSubjectId(id);
                      const subject = subjects.find((item) => item.id === id);
                      if (subject?.type === '我的主体' && subject.desc) {
                        handlePromptChange(clampPrompt(subject.desc, tier.promptMax));
                      }
                    }}
                    onCreateSubject={() => setCreatingSubject(true)}
                    referenceMode={referenceMode}
                    onReferenceModeChange={setReferenceMode}
                    onResetReference={handleResetReference}
                    uploads={uploads}
                    onAddFiles={handleAddFiles}
                    onRemoveUpload={handleRemoveUpload}
                    onHistoryClick={history}
                    prompt={prompt}
                    promptMax={tier.promptMax}
                    onPromptChange={handlePromptChange}
                    smartStoryboard={smartStoryboard}
                    onToggleSmartStoryboard={() =>
                      setSmartStoryboard((prev) => {
                        if (!prev) setCustomStoryboardOpen(false);
                        return !prev;
                      })
                    }
                    customStoryboardOpen={customStoryboardOpen}
                    onOpenStoryboard={() => {
                      setCustomStoryboardOpen(true);
                      setSmartStoryboard(false);
                    }}
                    onCloseStoryboard={() => {
                      setCustomStoryboardOpen(false);
                      setSmartStoryboard(true);
                    }}
                    shots={shots}
                    onShotsChange={setShots}
                    onOpenPromptLibrary={() => setPromptLibraryOpen(true)}
                    onOpenCamera={() => setCameraOpen(true)}
                    onPolish={handlePolish}
                    polishError={polishError}
                    params={params}
                    onParamsChange={setParams}
                    paramsOpen={paramsOpen}
                    onToggleParams={() => setParamsOpen((value) => !value)}
                    onCloseParams={() => setParamsOpen(false)}
                    audioSync={audioSync}
                    onToggleAudioSync={() => setAudioSync((value) => !value)}
                    generating={false}
                    onGenerate={handleGenerate}
                    onMembershipClick={() => setMembershipOpen(true)}
                    onBrowseTemplates={handleBrowseTemplates}
                  />
                ) : (
                  <ModeWorkbench
                    key={activeTab}
                    tab={activeTab}
                    subjects={subjects}
                    subjectId={subjectId}
                    onSubjectSelect={setSubjectId}
                    onCreateSubject={() => setCreatingSubject(true)}
                    onHistoryClick={history}
                    onOpenCloneWorkbench={() => setLibraryTab('clone')}
                  />
                )}
              </div>
            </div>

            <TemplateLibrary
              tab={libraryTab}
              onTabChange={setLibraryTab}
              showCloneTab={activeTab === '视频复刻'}
              category={libraryCategory}
              onCategoryChange={setLibraryCategory}
              onUseTemplate={handleUseTemplate}
              creations={creations}
              signedIn={Boolean(token)}
              onLoginClick={history}
            />
          </div>
        </div>
      </StudioFrame>
      {creatingSubject && (
        <CreateSubjectDialog
          onClose={() => setCreatingSubject(false)}
          onSave={handleCreateSubject}
        />
      )}
      <PromptLibraryModal
        open={promptLibraryOpen}
        onOpenChange={setPromptLibraryOpen}
        prompt={prompt}
        myTemplates={myTemplates}
        onAddManual={handleAddManualTemplate}
        onInsert={handleInsertTemplate}
      />

      <CameraModal
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        camera={camera}
        onChange={setCamera}
        onReset={() => setCamera(DEFAULT_CAMERA)}
        onSave={handleSaveCamera}
      />

      <MembershipDialog
        open={membershipOpen}
        onOpenChange={setMembershipOpen}
        modelName={tier.modelName}
        paramsText={paramsSummary(params)}
        price={tier.price * params.count}
        memberPrice={tier.memberPrice * params.count}
        onLogin={() => {
          setMembershipOpen(false);
          if (token) window.location.assign('/packages');
          else openLogin();
        }}
      />
    </>
  );
}
