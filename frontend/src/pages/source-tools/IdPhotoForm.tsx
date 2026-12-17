import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Eye, EyeOff, Layers, X } from 'lucide-react';
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '~/ui';
import { SOURCE_IMAGE_ACCEPT } from './constants';
import { ProfilePhotoBrief } from './ProfilePhotoBrief';
import { ProfileSelect } from './ProfileSelect';
import {
  ID_PHOTO_BACKGROUNDS,
  ID_PHOTO_EXTRA_MAX_LENGTH,
  ID_PHOTO_EXTRA_PLACEHOLDER,
  ID_PHOTO_HELP_TEXT,
  ID_PHOTO_QUANTITY_OPTIONS,
  ID_PHOTO_SAMPLES,
  ID_PHOTO_SIZES,
  ID_PHOTO_UPLOAD_TIPS,
  type IdPhotoBackground,
  type IdPhotoSize,
} from './id-photo-config';
import { idPhotoSizeOf, type IdPhotoState } from './id-photo-logic';
import type { SourceImage } from './types';

function IdPhotoHelp({ label, text }: { label: string; text: string }) {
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
  onSample: (sample: (typeof ID_PHOTO_SAMPLES)[number]) => void;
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
          <span className="id-photo-upload-count">{portrait.length}/1</span>
          {showSamples && (
            <div className="profile-sample-list">
              {ID_PHOTO_SAMPLES.map((sample) => {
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
            {ID_PHOTO_UPLOAD_TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
      {error && <p className="source-tool-error" role="alert">{error}</p>}
    </section>
  );
}

export interface IdPhotoFormProps {
  state: IdPhotoState;
  errors: { portrait?: string };
  checked: boolean;
  missingSteps: string[];
  totalImages: number;
  totalPoints: number;
  onReset: () => void;
  onGenerate: () => void;
  onAddPortrait: (files: FileList | File[]) => void;
  onSelectSample: (sample: (typeof ID_PHOTO_SAMPLES)[number]) => void;
  onRemovePortrait: (id: string) => void;
  onSetSize: (size: IdPhotoSize) => void;
  onSetBg: (bg: IdPhotoBackground) => void;
  onSetExtra: (value: string) => void;
  onSetQuantity: (value: number) => void;
}

export function IdPhotoForm(props: IdPhotoFormProps) {
  const { state, errors, checked, missingSteps, totalImages, totalPoints } = props;
  const blocked = missingSteps.length > 0;
  const size = idPhotoSizeOf(state.size);

  return (
    <aside className="source-tool-form profile-photo-form">
      <header className="profile-form-head">
        <div className="id-photo-form-heading">
          <h1 className="profile-form-title">
            证件照制作
            <IdPhotoHelp label="证件照制作" text={ID_PHOTO_HELP_TEXT} />
          </h1>
          <p className="id-photo-form-subtitle">多规格 · 多底色 · 保持人物五官不变</p>
        </div>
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
          <SectionTitle required deco>证件照规格</SectionTitle>
          <div className="id-photo-specs" role="group" aria-label="证件照规格">
            {ID_PHOTO_SIZES.map((item) => {
              const active = state.size === item.value;
              return (
                <button
                  type="button"
                  key={item.value}
                  className={`id-photo-spec ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => props.onSetSize(item.value)}
                >
                  <span className="id-photo-spec-name">{item.name}</span>
                  <small>({item.mm})</small>
                  {active && <span className="id-photo-check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
          <p className="id-photo-tip">
            <b>Tips.</b>
            <span>按选中规格输出冲印级尺寸（{size.px} 像素）。</span>
          </p>
        </section>

        <section className="profile-card">
          <SectionTitle required deco>底色</SectionTitle>
          <div className="id-photo-bgs" role="group" aria-label="底色">
            {ID_PHOTO_BACKGROUNDS.map((item) => {
              const active = state.bg === item.value;
              return (
                <button
                  type="button"
                  key={item.value}
                  className={`id-photo-bg ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => props.onSetBg(item.value)}
                >
                  <span className={`id-photo-bg-dot id-photo-bg-dot--${item.value}`} aria-hidden="true" />
                  {item.label}
                  {active && <span className="id-photo-check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
        </section>

        <ProfilePhotoBrief
          value={state.extra}
          onChange={props.onSetExtra}
          placeholder={ID_PHOTO_EXTRA_PLACEHOLDER}
          maxLength={ID_PHOTO_EXTRA_MAX_LENGTH}
        />

        <section className="profile-card">
          <SectionTitle deco>生成套数</SectionTitle>
          <div className="profile-count-list">
            <div className="profile-count-row">
              <span className="profile-count-icon" aria-hidden="true"><Layers /></span>
              <span className="profile-count-label">生成套数</span>
              <span className="profile-count-right">
                <span className="profile-count-unit">张数</span>
                <ProfileSelect
                  label="生成套数"
                  value={String(state.quantity)}
                  options={ID_PHOTO_QUANTITY_OPTIONS.map((count) => ({ value: String(count), label: String(count) }))}
                  onChange={(value) => props.onSetQuantity(Number(value))}
                />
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
