import { useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Layers, Maximize2, Sparkles, Trash2, X } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Tooltip, TooltipContent, TooltipTrigger } from '~/ui';
import {
  AI_EDIT_BRIEF_MAX_LENGTH,
  AI_EDIT_BRIEF_PLACEHOLDER,
  AI_EDIT_CASE_TIP,
  AI_EDIT_HELP,
  AI_EDIT_INSTRUCTION_EXAMPLES,
  AI_EDIT_MAX_IMAGES,
  AI_EDIT_MODEL_TIP,
  AI_EDIT_QUICK_PLAYS,
  AI_EDIT_RATIO_BOX,
  AI_EDIT_RESOLUTION_TIP,
  AI_EDIT_SAMPLES,
  AI_EDIT_TITLE,
  AI_EDIT_UPLOAD_TIPS,
} from './ai-edit-config';
import { aiEditPointsPerImage, type AiEditState } from './ai-edit-logic';
import { SOURCE_IMAGE_ACCEPT } from './constants';
import { ProfileSelect } from './ProfileSelect';
import {
  PRO_MODELS,
  PRO_QUANTITY_OPTIONS,
  PRO_RATIOS,
  PRO_RESOLUTIONS,
  type ProModelKey,
  type ProRatio,
  type ProResolution,
} from './pro-styles';
import type { SourceImage } from './types';

function HelpTip({ label, text }: { label: string; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className="profile-help" aria-label={`${label}说明`}>
          ?
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" align="center" sideOffset={6} className="profile-help-tip">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

function SectionTitle({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <h3 className="profile-section-title">
      {children}
      {required && <i className="profile-required" aria-hidden="true">*</i>}
      <span className="profile-title-deco" aria-hidden="true" />
    </h3>
  );
}

function UploadSection({
  images,
  error,
  onFiles,
  onSample,
  onRemove,
}: {
  images: SourceImage[];
  error?: string;
  onFiles: (files: FileList | File[]) => void;
  onSample: (sample: (typeof AI_EDIT_SAMPLES)[number]) => void;
  onRemove: (id: string) => void;
}) {
  const [showSamples, setShowSamples] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) onFiles(event.target.files);
    event.target.value = '';
  };
  const full = images.length >= AI_EDIT_MAX_IMAGES;

  return (
    <section className="profile-card profile-upload-card">
      <div className="profile-upload-head">
        <h3 className="profile-upload-label">
          上传图片
          <i className="profile-required" aria-hidden="true">*</i>
          <span className="ai-edit-upload-count">{images.length}/{AI_EDIT_MAX_IMAGES}</span>
        </h3>
      </div>
      <div className="profile-upload-body" data-invalid={Boolean(error) || undefined}>
        <div className="ai-edit-upload-buttons">
          <button type="button" className="profile-upload-btn" onClick={() => fileInputRef.current?.click()}>
            + 本地上传
          </button>
          <button type="button" className="profile-upload-btn" onClick={() => fileInputRef.current?.click()}>
            从素材库导入
          </button>
          <button type="button" className="profile-upload-btn" onClick={() => mobileInputRef.current?.click()}>
            手机上传
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={SOURCE_IMAGE_ACCEPT}
          className="sr-only"
          aria-label="上传图片"
          onChange={handleChange}
        />
        <input
          ref={mobileInputRef}
          type="file"
          multiple
          accept={SOURCE_IMAGE_ACCEPT}
          capture="environment"
          className="sr-only"
          aria-label="手机上传图片"
          onChange={handleChange}
        />

        {images.length > 0 && (
          <div className="profile-style-thumbs ai-edit-upload-grid" aria-label="已上传图片">
            {images.map((image) => (
              <div className="profile-style-thumb" key={image.id}>
                <img src={image.url} alt={image.name} />
                <button
                  type="button"
                  className="profile-style-thumb-x"
                  aria-label={`移除 ${image.name}`}
                  onClick={() => onRemove(image.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="profile-sample-bar">
          <button
            type="button"
            className="profile-sample-toggle"
            aria-label={showSamples ? '隐藏推荐示例' : '显示推荐示例'}
            aria-expanded={showSamples}
            onClick={() => setShowSamples((current) => !current)}
          >
            {showSamples ? <EyeOffIcon /> : <EyeIcon />}
          </button>
          <span className="profile-sample-label">推荐示例</span>
          {showSamples && (
            <div className="profile-sample-list">
              {AI_EDIT_SAMPLES.map((sample) => {
                const active = images[0]?.id === sample.id;
                return (
                  <button
                    type="button"
                    key={sample.id}
                    className={`profile-sample ${active ? 'is-active' : ''}`}
                    aria-label={sample.name}
                    aria-pressed={active}
                    onClick={() => onSample(sample)}
                  >
                    <img src={sample.url} alt="" loading="lazy" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="profile-upload-tips">
          <span className="profile-upload-tips-head">Tips.</span>
          <ul>
            {AI_EDIT_UPLOAD_TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
      {error && <p className="source-tool-error" role="alert">{error}</p>}
      {full && <p className="source-tool-help ai-edit-upload-full">已达到最多 {AI_EDIT_MAX_IMAGES} 张，移除后可继续添加。</p>}
    </section>
  );
}

function EyeIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>;
}
function EyeOffIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.2 6.2A17.4 17.4 0 0 0 2 12s3.5 7 10 7c1 0 2-.1 2.8-.4"/></svg>;
}

function BriefSection({
  value,
  error,
  hasImages,
  onChange,
}: {
  value: string;
  error?: string;
  hasImages: boolean;
  onChange: (value: string) => void;
}) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const zoomRef = useRef<HTMLTextAreaElement>(null);
  const briefRef = useRef<HTMLTextAreaElement>(null);

  const insert = (text: string) => {
    onChange(text);
    setExamplesOpen(false);
    briefRef.current?.focus();
  };

  return (
    <section className="profile-card">
      <div className="profile-card-head ai-edit-brief-head">
        <SectionTitle>修改指令</SectionTitle>
        <div className="ai-edit-brief-actions">
          <button type="button" className="ai-edit-link-btn" onClick={() => setExamplesOpen(true)}>
            指令案例
          </button>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="ai-edit-ai-write-wrap" tabIndex={hasImages ? 0 : undefined}>
                <button type="button" className="ai-edit-link-btn" disabled={!hasImages} onClick={() => insert(AI_EDIT_INSTRUCTION_EXAMPLES[0].prompt)}>
                  AI 帮写
                </button>
              </span>
            </TooltipTrigger>
            {!hasImages && <TooltipContent side="top" className="profile-help-tip">请先上传图片，AI 才能看图帮你写指令</TooltipContent>}
          </Tooltip>
        </div>
      </div>

      <div className="ai-edit-quick-plays" role="group" aria-label="快捷玩法">
        {AI_EDIT_QUICK_PLAYS.map((play) => (
          <button type="button" key={play.id} className="ai-edit-quick-play" aria-label={play.label} onClick={() => insert(play.prompt)}>
            {play.label}
          </button>
        ))}
      </div>

      <div className="profile-brief-panel" data-invalid={Boolean(error) || undefined}>
        <textarea
          ref={briefRef}
          className="profile-brief-textarea"
          aria-label="修改指令"
          maxLength={AI_EDIT_BRIEF_MAX_LENGTH}
          placeholder={AI_EDIT_BRIEF_PLACEHOLDER}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <div className="profile-brief-foot">
          <button type="button" className="profile-brief-zoom" onClick={() => setZoomOpen(true)}>
            <Maximize2 aria-hidden="true" />
            放大编辑
          </button>
          <div className="profile-brief-meta">
            <span className="profile-brief-count">{value.length}/{AI_EDIT_BRIEF_MAX_LENGTH}</span>
            <button
              type="button"
              className="profile-brief-clear"
              aria-label="清空修改指令"
              disabled={value.length === 0}
              onClick={() => onChange('')}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {error && <p className="source-tool-error" role="alert">{error}</p>}

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent
          showCloseButton={false}
          className="profile-zoom-dialog flex flex-col gap-0 p-0 sm:max-w-none"
          overlayClassName="profile-zoom-overlay"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            zoomRef.current?.focus();
          }}
        >
          <DialogHeader className="profile-zoom-head">
            <DialogTitle className="profile-zoom-title">修改指令</DialogTitle>
            <DialogDescription className="sr-only">放大编辑修改指令</DialogDescription>
            <button type="button" className="profile-zoom-close" aria-label="关闭放大编辑" onClick={() => setZoomOpen(false)}>
              <X aria-hidden="true" />
            </button>
          </DialogHeader>
          <textarea
            ref={zoomRef}
            className="profile-zoom-textarea"
            aria-label="修改指令（放大编辑）"
            maxLength={AI_EDIT_BRIEF_MAX_LENGTH}
            placeholder={AI_EDIT_BRIEF_PLACEHOLDER}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="profile-zoom-foot">
            <span className="profile-zoom-count">{value.length}/{AI_EDIT_BRIEF_MAX_LENGTH}</span>
            <div className="profile-zoom-actions">
              <button type="button" className="profile-zoom-clear" disabled={value.length === 0} onClick={() => onChange('')}>清空</button>
              <button type="button" className="profile-zoom-done" onClick={() => setZoomOpen(false)}>完成</button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={examplesOpen} onOpenChange={setExamplesOpen}>
        <DialogContent
          showCloseButton={false}
          className="ai-edit-case-dialog flex flex-col gap-0 p-0"
          overlayClassName="profile-zoom-overlay"
        >
          <DialogHeader className="profile-zoom-head ai-edit-case-head">
            <DialogTitle className="profile-zoom-title">指令案例</DialogTitle>
            <DialogDescription className="sr-only">参考案例与对应改图指令</DialogDescription>
            <button type="button" className="profile-zoom-close" aria-label="关闭指令案例" onClick={() => setExamplesOpen(false)}>
              <X aria-hidden="true" />
            </button>
          </DialogHeader>
          <div className="ai-edit-case-body">
            <p className="ai-edit-case-tip">{AI_EDIT_CASE_TIP}</p>
            <div className="ai-edit-case-grid">
              {AI_EDIT_INSTRUCTION_EXAMPLES.map((example) => (
                <article className="ai-edit-case-card" key={example.id}>
                  <div className="ai-edit-case-shot">
                    <img src={example.image} alt={`${example.prompt} 效果对照`} loading="lazy" />
                    <em>Before / After</em>
                  </div>
                  <div className="ai-edit-case-foot">
                    <span className="ai-edit-case-cmd">指令：{example.prompt}</span>
                    <button type="button" className="ai-edit-case-use" onClick={() => insert(example.prompt)}>用此指令</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function RatioSection({ value, onChange }: { value: ProRatio; onChange: (value: ProRatio) => void }) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const currentIndex = Math.max(0, PRO_RATIOS.indexOf(value));
    const lastIndex = PRO_RATIOS.length - 1;
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = currentIndex >= lastIndex ? 0 : currentIndex + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = currentIndex <= 0 ? lastIndex : currentIndex - 1;
    else nextIndex = event.key === 'Home' ? 0 : lastIndex;
    onChange(PRO_RATIOS[nextIndex]);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  };

  return (
    <section className="profile-card">
      <SectionTitle required>生成比例</SectionTitle>
      <div className="profile-ratios ai-edit-ratios" role="radiogroup" aria-label="生成比例" onKeyDown={handleKeyDown}>
        {PRO_RATIOS.map((ratio) => {
          const active = value === ratio;
          const [width, height] = AI_EDIT_RATIO_BOX[ratio];
          return (
            <button
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={ratio}
              tabIndex={active ? 0 : -1}
              key={ratio}
              className={`profile-ratio ${active ? 'is-active' : ''}`}
              onClick={() => onChange(ratio)}
            >
              <span className="profile-ratio-box"><span className="profile-ratio-rect" style={{ width, height }} /></span>
              <span className="profile-ratio-name">{ratio}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export interface AiEditFormProps {
  state: AiEditState;
  errors: { images?: string; brief?: string };
  checked: boolean;
  missingSteps: string[];
  totalImages: number;
  totalPoints: number;
  onReset: () => void;
  onGenerate: () => void;
  onAddImages: (files: FileList | File[]) => void;
  onSelectSample: (sample: (typeof AI_EDIT_SAMPLES)[number]) => void;
  onRemoveImage: (id: string) => void;
  onSetBrief: (value: string) => void;
  onSetAspect: (value: ProRatio) => void;
  onSetQuantity: (value: number) => void;
  onSetModelKey: (value: ProModelKey) => void;
  onSetResolution: (value: ProResolution) => void;
}

export function AiEditForm(props: AiEditFormProps) {
  const { state, errors, checked, missingSteps, totalImages, totalPoints } = props;
  const blocked = missingSteps.length > 0;
  const pointsPerImage = aiEditPointsPerImage(state.modelKey, state.resolution);
  const resolutionOptions = PRO_RESOLUTIONS[state.modelKey].map((item) => ({ value: item.id, label: item.id }));
  const modelOptions = PRO_MODELS.map((model) => ({ value: model.id, label: model.label, badge: model.badge }));

  return (
    <aside className="source-tool-form profile-photo-form ai-edit-form">
      <header className="profile-form-head">
        <h1 className="profile-form-title">
          {AI_EDIT_TITLE}
          <HelpTip label={AI_EDIT_TITLE} text={AI_EDIT_HELP} />
        </h1>
        <Button type="button" variant="ghost" size="sm" className="profile-new-task" onClick={props.onReset}>
          + 新建任务
        </Button>
      </header>

      <div className="source-tool-form-scroll profile-form-scroll ai-edit-form-scroll">
        <UploadSection
          images={state.images}
          error={errors.images}
          onFiles={props.onAddImages}
          onSample={props.onSelectSample}
          onRemove={props.onRemoveImage}
        />

        <BriefSection
          value={state.brief}
          error={errors.brief}
          hasImages={state.images.length > 0}
          onChange={props.onSetBrief}
        />

        <RatioSection value={state.aspect} onChange={props.onSetAspect} />

        <section className="profile-card">
          <SectionTitle>生成张数</SectionTitle>
          <div className="profile-count-list">
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Layers /></span>
              <span className="profile-count-label">张数</span>
              <span className="profile-count-right">
                <ProfileSelect
                  label="生成张数"
                  value={String(state.quantity)}
                  options={PRO_QUANTITY_OPTIONS.map((count) => ({ value: String(count), label: String(count) }))}
                  onChange={(value) => props.onSetQuantity(Number(value))}
                />
              </span>
            </div>
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Sparkles /></span>
              <span className="profile-count-label">出图模型</span>
              <HelpTip label="出图模型" text={AI_EDIT_MODEL_TIP} />
              <span className="profile-count-right">
                <ProfileSelect label="出图模型" value={state.modelKey} options={modelOptions} onChange={(value) => props.onSetModelKey(value as ProModelKey)} />
              </span>
            </div>
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Maximize2 /></span>
              <span className="profile-count-label">分辨率</span>
              <HelpTip label="分辨率" text={AI_EDIT_RESOLUTION_TIP} />
              <span className="profile-count-right">
                <span className="profile-count-unit">{pointsPerImage} 积分/张</span>
                <ProfileSelect label="分辨率" value={state.resolution} options={resolutionOptions} onChange={(value) => props.onSetResolution(value as ProResolution)} />
              </span>
            </div>
          </div>
        </section>

        {checked && <p className="source-tool-valid" role="status">配置已检查，可以继续调整参数。</p>}
      </div>

      <div className="source-tool-submit profile-submit">
        <div className="profile-submit-meta">约消耗 {totalPoints} 积分</div>
        <Button
          type="button"
          data-testid="tool-primary-button"
          className="profile-go"
          disabled={blocked}
          onClick={props.onGenerate}
        >
          <span>✦ 开始生成 {totalImages} 张</span>
          <span className="profile-go-cost">{totalPoints} 积分</span>
        </Button>
      </div>
    </aside>
  );
}
