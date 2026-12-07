import {
  CANVAS_TOOL_DROPZONE_WITH_PLAIN,
  ColorStudio,
  ModelPicker,
  ToolCard,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  type ToolAsset,
  type UploadSpec,
} from './components';
import { CAPABILITY, MATTING_COLOR_SWATCHES } from './constants';
import { BackgroundRemoveUploadPreview } from './UploadPreview';

const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)]',
  'max-[901px]:h-auto',
  'min-[901px]:max-[1366px]:[&_[data-slot=image-upload-header]]:gap-1!',
  'min-[901px]:max-[1366px]:[&_[data-slot=image-upload-actions]]:gap-1!',
].join(' ');
const FORM_CARD_CLASSES = 'flex h-full min-h-0 flex-col max-[901px]:h-auto';
const FORM_SCROLL_CLASSES = [
  'grid min-h-0 flex-1 content-start gap-[var(--space-10)] overflow-y-auto',
  'max-[901px]:mb-3 max-[901px]:flex-none max-[901px]:overflow-visible',
].join(' ');
const COLOR_CARD_CLASSES = [
  'min-[901px]:max-[1366px]:[&_.pk-section-title]:text-xs!',
  'max-[901px]:min-h-[176px]',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');

interface BackgroundRemoveLeftProps {
  upload: UploadSpec;
  images: ToolAsset[];
  uploading: boolean;
  allowedAccept: string;
  onFiles: (files: FileList | File[]) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  onRemove: (id: string) => void;
  onPreviewImage: (url: string) => void;
  selectedColor: string;
  onSelectedColorChange: (value: string) => void;
  customColor: string;
  onCustomColorChange: (value: string) => void;
  customAlpha: number;
  onCustomAlphaChange: (value: number) => void;
  blocked: boolean;
  unavailableReason?: string | null;
  submitting: boolean;
  canSubmit: boolean;
  creditLabel?: string;
  ratio: string;
  onRatioChange: (value: string) => void;
  resolution: string;
  onResolutionChange: (value: string) => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onSubmit: () => void;
}

/** 一键抠图左栏：上传、背景色选择、模型设置与提交。 */
export function BackgroundRemoveLeft({
  upload,
  images,
  uploading,
  allowedAccept,
  onFiles,
  onOpenLibrary,
  onOpenMobile,
  onRemove,
  onPreviewImage,
  selectedColor,
  onSelectedColorChange,
  customColor,
  onCustomColorChange,
  customAlpha,
  onCustomAlphaChange,
  blocked,
  unavailableReason,
  submitting,
  canSubmit,
  creditLabel,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  settingsOpen,
  onToggleSettings,
  onSubmit,
}: BackgroundRemoveLeftProps) {
  return (
    <aside className={LEFT_PANE_CLASSES}>
      <div className={FORM_CARD_CLASSES}>
        <div className={FORM_SCROLL_CLASSES}>
          <ToolUploadCard
            upload={{
              ...upload,
              dropzoneClassName: CANVAS_TOOL_DROPZONE_WITH_PLAIN,
            }}
            images={images}
            uploading={uploading}
            allowedAccept={allowedAccept}
            renderUploadPreview={([image], controls) =>
              image && (
                <BackgroundRemoveUploadPreview
                  image={image}
                  uploading={controls.uploading}
                  onPreview={() => controls.preview(image)}
                  onOpen={controls.open}
                />
              )
            }
            onFiles={onFiles}
            onOpenLibrary={onOpenLibrary}
            onOpenMobile={onOpenMobile}
            onRemove={onRemove}
            onPreview={(image) => onPreviewImage(image.url)}
          />

          <ToolCard title="背景颜色" className={COLOR_CARD_CLASSES}>
            <ColorStudio
              options={MATTING_COLOR_SWATCHES}
              value={selectedColor}
              onChange={onSelectedColorChange}
              customColor={customColor}
              onCustomColor={onCustomColorChange}
              customAlpha={customAlpha}
              onCustomAlpha={onCustomAlphaChange}
              onClear={() => onSelectedColorChange('transparent')}
              clearLabel="透明底"
              ariaLabel="背景颜色"
            />
          </ToolCard>
        </div>

        {blocked && unavailableReason && !submitting && (
          <p className={SUBMIT_NOTICE_CLASSES}>{unavailableReason}</p>
        )}

        <ToolSubmitBar
          submitting={submitting}
          disabled={!canSubmit || blocked}
          label="开始抠图"
          creditLabel={creditLabel}
          settings={
            <ToolSettingsPopover
              open={settingsOpen}
              onToggle={onToggleSettings}
              ratio={ratio}
              onRatioChange={onRatioChange}
              resolution={resolution}
              onResolutionChange={onResolutionChange}
              capabilityId={CAPABILITY}
              showRatio
              showResolution={false}
              modelPicker={
                <ModelPicker
                  capability={CAPABILITY}
                  requiredInputs={[]}
                  options={{ ratio, resolution }}
                />
              }
            />
          }
          onSubmit={onSubmit}
        />
      </div>
    </aside>
  );
}
