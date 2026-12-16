import { useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Eye, EyeOff, Layers, Maximize2, Sparkles, X } from 'lucide-react';
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '~/ui';
import { SOURCE_IMAGE_ACCEPT } from './constants';
import { ProfilePhotoBrief } from './ProfilePhotoBrief';
import { ProfileSelect } from './ProfileSelect';
import {
  PRO_BACKGROUNDS,
  PRO_BG_REF_HINT,
  PRO_FRAMES,
  PRO_HELP_TEXT,
  PRO_MAX_REFS,
  PRO_MODEL_TIP,
  PRO_MODELS,
  PRO_QUANTITY_OPTIONS,
  PRO_RATIOS,
  PRO_RESOLUTION_TIP,
  PRO_RESOLUTIONS,
  PRO_SAMPLES,
  PRO_STYLE_HINT,
  PRO_STYLES,
  PRO_UPLOAD_TIPS,
  type ProModelKey,
  type ProRatio,
  type ProResolution,
} from './pro-styles';
import {
  profilePointsPerImage,
  profileStyleCount,
  type ProfilePhotoState,
} from './profile-photo-logic';
import type { SourceImage } from './types';

const RATIO_BOX: Record<ProRatio, [number, number]> = {
  '1:1': [16, 16],
  '2:3': [12, 18],
  '3:2': [18, 12],
  '3:4': [12, 16],
  '4:3': [16, 12],
  '4:5': [12, 15],
  '5:4': [15, 12],
  '9:16': [10, 18],
  '16:9': [18, 10],
  '1:2': [10, 20],
  '2:1': [20, 10],
  '21:9': [21, 9],
};

const STYLE_MAP = new Map(PRO_STYLES.map((item) => [item.value, item]));

function ProfileHelp({ label, text }: { label: string; text: string }) {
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

function SectionTitle({ children, required, deco }: { children: ReactNode; required?: boolean; deco?: boolean }) {
  return (
    <h3 className="profile-section-title">
      {children}
      {required && <i className="profile-required" aria-hidden="true">*</i>}
      {deco && <span className="profile-title-deco" aria-hidden="true" />}
    </h3>
  );
}

function UploadSection({
  portrait,
  error,
  onFiles,
  onSample,
  onRemove,
}: {
  portrait: SourceImage[];
  error?: string;
  onFiles: (files: FileList | File[]) => void;
  onSample: (sample: (typeof PRO_SAMPLES)[number]) => void;
  onRemove: (id: string) => void;
}) {
  const [showSamples, setShowSamples] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) onFiles(event.target.files);
    event.target.value = '';
  };

  return (
    <section className="profile-card profile-upload-card">
      <div className="profile-upload-head">
        <h3 className="profile-upload-label">
          上传人像照
          <i className="profile-required" aria-hidden="true">*</i>
        </h3>
      </div>
      <div className="profile-upload-body" data-invalid={Boolean(error) || undefined}>
        <div className="profile-upload-buttons">
          <button type="button" className="profile-upload-btn" onClick={() => fileInputRef.current?.click()}>
            + 本地上传
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={SOURCE_IMAGE_ACCEPT}
          className="sr-only"
          aria-label="上传人像照"
          onChange={handleChange}
        />

        {portrait.length > 0 && (
          <div className="profile-portrait-preview">
            {portrait.map((image) => (
              <div className="profile-style-thumb profile-portrait-thumb" key={image.id}>
                <img src={image.url} alt={image.name} />
                <button type="button" className="profile-style-thumb-x" aria-label={`移除 ${image.name}`} onClick={() => onRemove(image.id)}>
                  <X aria-hidden="true" />
                </button>
              </div>
            ))}
            <span className="profile-portrait-name">{portrait[0].name}</span>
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
            {showSamples ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
          <span className="profile-sample-label">推荐示例</span>
          {showSamples && (
            <div className="profile-sample-list">
              {PRO_SAMPLES.map((sample) => {
                const active = portrait[0]?.id === sample.id;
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
          <span className="profile-upload-tips-head">上传提示</span>
          <ul>
            {PRO_UPLOAD_TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
      {error && <p className="source-tool-error" role="alert">{error}</p>}
    </section>
  );
}

export interface ProfilePhotoFormProps {
  state: ProfilePhotoState;
  errors: { portrait?: string; refs?: string };
  checked: boolean;
  missingSteps: string[];
  totalImages: number;
  totalPoints: number;
  onOpenLibrary: () => void;
  onReset: () => void;
  onGenerate: () => void;
  onAddPortrait: (files: FileList | File[]) => void;
  onSelectSample: (sample: (typeof PRO_SAMPLES)[number]) => void;
  onRemovePortrait: (id: string) => void;
  onAddRefs: (files: FileList | File[]) => void;
  onRemoveRef: (id: string) => void;
  onToggleStyle: (value: string) => void;
  onToggleFrame: (value: string) => void;
  onToggleBg: (value: string) => void;
  onSetExtra: (value: string) => void;
  onSetAspect: (value: ProRatio) => void;
  onSetQuantity: (value: number) => void;
  onSetModelKey: (value: ProModelKey) => void;
  onSetResolution: (value: ProResolution) => void;
}

export function ProfilePhotoForm(props: ProfilePhotoFormProps) {
  const { state, errors, checked, missingSteps, totalImages, totalPoints } = props;
  const selectedStyles = useMemo(
    () => state.styles.map((value) => STYLE_MAP.get(value)).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [state.styles],
  );
  const hasStyleSelection = selectedStyles.length > 0 || state.refs.length > 0;
  const styleCount = profileStyleCount(state);
  const pointsPerImage = profilePointsPerImage(state.modelKey, state.resolution);
  const showSummary = state.frames.length > 1 || state.bgs.length > 1 || state.quantity > 1 || styleCount > 1;
  const refsFull = state.refs.length >= PRO_MAX_REFS;
  const blocked = missingSteps.length > 0;

  const handleRefChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) props.onAddRefs(event.target.files);
    event.target.value = '';
  };

  const handleAspectKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const currentIndex = Math.max(0, PRO_RATIOS.indexOf(state.aspect));
    const lastIndex = PRO_RATIOS.length - 1;
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = currentIndex >= lastIndex ? 0 : currentIndex + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = currentIndex <= 0 ? lastIndex : currentIndex - 1;
    else nextIndex = event.key === 'Home' ? 0 : lastIndex;
    props.onSetAspect(PRO_RATIOS[nextIndex]);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  };

  const modelOptions = PRO_MODELS.map((model) => ({ value: model.id, label: model.label, badge: model.badge }));
  const resolutionOptions = PRO_RESOLUTIONS[state.modelKey].map((item) => ({ value: item.id, label: item.id }));

  return (
    <aside className="source-tool-form profile-photo-form">
      <header className="profile-form-head">
        <h1 className="profile-form-title">
          AI 职业形象照
          <ProfileHelp label="职业形象照" text={PRO_HELP_TEXT} />
        </h1>
        <Button type="button" variant="ghost" size="sm" className="profile-new-task" onClick={props.onReset}>
          + 新建任务
        </Button>
      </header>

      <div className="source-tool-form-scroll profile-form-scroll">
        <UploadSection
          portrait={state.portrait}
          error={errors.portrait}
          onFiles={props.onAddPortrait}
          onSample={props.onSelectSample}
          onRemove={props.onRemovePortrait}
        />

        <section className="profile-card">
          <SectionTitle required deco>形象风格</SectionTitle>
          <div className="profile-style-box">
            {!hasStyleSelection ? (
              <button type="button" className="profile-style-drop" data-profile-style-opener onClick={props.onOpenLibrary}>
                <span className="profile-style-drop-plus" aria-hidden="true">＋</span>
                <span className="profile-style-avatar" aria-hidden="true">
                  <svg width="48" height="62" viewBox="0 0 48 62" fill="none">
                    <ellipse cx="24" cy="16" rx="11" ry="13" fill="currentColor" />
                    <path d="M5 62c0-12 8-22 19-22s19 10 19 22" fill="currentColor" />
                  </svg>
                </span>
                <span className="profile-style-drop-text">
                  <span className="profile-style-drop-main">选择多个形象风格</span>
                  <span className="profile-style-drop-sub">可一次选择多套职场形象，每套各出一张</span>
                </span>
              </button>
            ) : (
              <div className="profile-style-thumbs" aria-label="已选形象风格">
                {selectedStyles.map((item) => (
                  <div className="profile-style-thumb" key={item.value}>
                    <img src={item.thumb} alt={item.label} loading="lazy" />
                    <button
                      type="button"
                      className="profile-style-thumb-x"
                      aria-label={`移除 ${item.label}`}
                      onClick={() => props.onToggleStyle(item.value)}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {state.refs.map((image) => (
                  <div className="profile-style-thumb" key={image.id}>
                    <img src={image.url} alt={image.name} />
                    <button
                      type="button"
                      className="profile-style-thumb-x"
                      aria-label={`移除 ${image.name}`}
                      onClick={() => props.onRemoveRef(image.id)}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="profile-style-thumb profile-style-more"
                  data-profile-style-opener
                  aria-label="继续选择风格"
                  onClick={props.onOpenLibrary}
                >
                  ＋
                </button>
              </div>
            )}
            <div className="profile-style-actions">
              <label className={`profile-style-act ${refsFull ? 'is-disabled' : ''}`}>
                <input type="file" accept={SOURCE_IMAGE_ACCEPT} multiple disabled={refsFull} className="sr-only" aria-label="上传风格参考图" onChange={handleRefChange} />
                <span aria-hidden="true">＋</span>
                <span>上传参考图</span>
              </label>
              {state.refs.length > 0 && (
                <span className="profile-style-refs-count">参考图 {state.refs.length}/{PRO_MAX_REFS}</span>
              )}
            </div>
          </div>
          <p className="profile-hint">{PRO_STYLE_HINT}</p>
          {errors.refs && <p className="source-tool-error" role="alert">{errors.refs}</p>}
        </section>

        <section className="profile-card">
          <SectionTitle required>构图</SectionTitle>
          <div className="profile-pills" role="group" aria-label="构图">
            {PRO_FRAMES.map((item) => {
              const active = state.frames.includes(item.value);
              return (
                <button
                  type="button"
                  key={item.value}
                  className={`profile-pill ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => props.onToggleFrame(item.value)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="profile-card">
          <SectionTitle>背景</SectionTitle>
          <div className="profile-pills" role="group" aria-label="背景">
            {PRO_BACKGROUNDS.map((item) => {
              const active = state.bgs.includes(item.value);
              return (
                <button
                  type="button"
                  key={item.value}
                  className={`profile-pill ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => props.onToggleBg(item.value)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {state.bgs.length > 0 && state.refs.length > 0 && <p className="profile-hint">{PRO_BG_REF_HINT}</p>}
        </section>

        <ProfilePhotoBrief value={state.extra} onChange={props.onSetExtra} />

        <section className="profile-card">
          <SectionTitle required>生成比例</SectionTitle>
          <div className="profile-ratios" role="radiogroup" aria-label="生成比例" onKeyDown={handleAspectKeyDown}>
            {PRO_RATIOS.map((ratio) => {
              const active = state.aspect === ratio;
              const [width, height] = RATIO_BOX[ratio];
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={ratio}
                  tabIndex={active ? 0 : -1}
                  key={ratio}
                  className={`profile-ratio ${active ? 'is-active' : ''}`}
                  onClick={() => props.onSetAspect(ratio)}
                >
                  <span className="profile-ratio-box">
                    <span className="profile-ratio-rect" style={{ width, height }} />
                  </span>
                  <span className="profile-ratio-name">{ratio}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="profile-card">
          <SectionTitle>生成套数</SectionTitle>
          <div className="profile-count-list">
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Layers /></span>
              <span className="profile-count-label">每种样式生成</span>
              <span className="profile-count-right">
                <span className="profile-count-unit">张数</span>
                <ProfileSelect
                  label="每种样式生成张数"
                  value={String(state.quantity)}
                  options={PRO_QUANTITY_OPTIONS.map((count) => ({ value: String(count), label: String(count) }))}
                  onChange={(value) => props.onSetQuantity(Number(value))}
                />
              </span>
            </div>
            {showSummary && (
              <p className="profile-count-total">= {styleCount} 种样式 × 每种 {state.quantity} 张 = 共 {totalImages} 张</p>
            )}
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Sparkles /></span>
              <span className="profile-count-label">出图模型</span>
              <ProfileHelp label="出图模型" text={PRO_MODEL_TIP} />
              <span className="profile-count-right">
                <ProfileSelect
                  label="出图模型"
                  value={state.modelKey}
                  options={modelOptions}
                  onChange={(value) => props.onSetModelKey(value as ProModelKey)}
                />
              </span>
            </div>
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Maximize2 /></span>
              <span className="profile-count-label">分辨率</span>
              <ProfileHelp label="分辨率" text={PRO_RESOLUTION_TIP} />
              <span className="profile-count-right">
                <span className="profile-count-unit">{pointsPerImage} 积分/张</span>
                <ProfileSelect
                  label="分辨率"
                  value={state.resolution}
                  options={resolutionOptions}
                  onChange={(value) => props.onSetResolution(value as ProResolution)}
                />
              </span>
            </div>
          </div>
        </section>

        {checked && <p className="source-tool-valid" role="status">配置已检查，可以继续调整参数。</p>}
      </div>

      <div className="source-tool-submit profile-submit">
        {blocked && (
          <div className="profile-blocked" id="profile-blocked-steps" role="status">
            {missingSteps.length > 1 && (
              <p className="profile-blocked-head">还需完成 {missingSteps.length} 步</p>
            )}
            <ol className="profile-blocked-list">
              {missingSteps.map((step, index) => (
                <li key={step}>
                  <span className="profile-blocked-no" aria-hidden="true">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="profile-submit-meta">约消耗 {totalPoints} 积分</div>
        <Button
          type="button"
          data-testid="tool-primary-button"
          className="profile-go"
          disabled={blocked}
          aria-describedby={blocked ? 'profile-blocked-steps' : undefined}
          onClick={props.onGenerate}
        >
          <span>✦ 开始生成 {totalImages} 张</span>
          <span className="profile-go-cost">{totalPoints} 积分</span>
        </Button>
      </div>
    </aside>
  );
}

