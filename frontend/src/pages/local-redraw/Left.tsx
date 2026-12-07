import { LocalRedrawAnnotationPanel } from './AnnotationPanel';
import {
  CANVAS_TOOL_DROPZONE_WITH_CARD,
  ModelPicker,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  type UploadSpec,
} from './components';
import { CAPABILITY } from './constants';
import type { LocalRedrawController } from './hooks';
import { LocalRedrawUploadPreview } from './UploadPreview';

const REQUIRED_INPUTS = ['mask'];
const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)]',
  'max-[901px]:h-auto',
].join(' ');
const FORM_CARD_CLASSES = 'flex h-full min-h-0 flex-col max-[901px]:h-auto';
const FORM_SCROLL_CLASSES = [
  'grid min-h-0 flex-1 content-start gap-[var(--space-10)] overflow-y-auto',
  'max-[901px]:overflow-visible',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');

interface LocalRedrawLeftProps {
  upload: UploadSpec;
  uploads: LocalRedrawController['uploads'];
  sourceImage: LocalRedrawController['sourceImage'];
  annotations: LocalRedrawController['annotations'];
  settings: Pick<
    LocalRedrawController,
    'ratio' | 'setRatio' | 'resolution' | 'setResolution' | 'settingsOpen' | 'toggleSettings'
  >;
  blocked: boolean;
  unavailableReason: LocalRedrawController['unavailableReason'];
  submitting: boolean;
  canSubmit: boolean;
  creditLabel: LocalRedrawController['creditLabel'];
  onPreview: (url: string) => void;
  onSubmit: () => void;
}

/**
 * 局部重绘左栏：上传、逐区描述、模型设置与提交。
 *
 * 纯展示组件：只消费页面传入的切片与回调，不直接取数、不读全局上下文。
 */
export function LocalRedrawLeft({
  upload,
  uploads,
  sourceImage,
  annotations,
  settings,
  blocked,
  unavailableReason,
  submitting,
  canSubmit,
  creditLabel,
  onPreview,
  onSubmit,
}: LocalRedrawLeftProps) {
  const uploadWithSkin = {
    ...upload,
    dropzoneClassName: CANVAS_TOOL_DROPZONE_WITH_CARD,
  };

  return (
    <aside className={LEFT_PANE_CLASSES}>
      <div className={FORM_CARD_CLASSES}>
        <div className={FORM_SCROLL_CLASSES}>
          <ToolUploadCard
            upload={uploadWithSkin}
            images={uploads.images}
            uploading={uploads.uploading}
            allowedAccept={uploads.allowedAccept}
            renderUploadPreview={([image], controls) =>
              image && (
                <LocalRedrawUploadPreview
                  image={image}
                  uploading={controls.uploading}
                  onPreview={() => controls.preview(image)}
                  onRemove={() => controls.remove(image.id)}
                  onOpen={controls.open}
                />
              )
            }
            onFiles={(files) => void uploads.uploadFiles(files)}
            onOpenLibrary={uploads.library.openLibrary}
            onOpenMobile={() => uploads.setMobileOpen(true)}
            onRemove={uploads.removeImage}
            onPreview={(image) => onPreview(image.url)}
          />

          {sourceImage && (
            <LocalRedrawAnnotationPanel {...annotations} accept={uploads.allowedAccept} />
          )}
        </div>

        {blocked && unavailableReason && !submitting && (
          <p className={SUBMIT_NOTICE_CLASSES}>{unavailableReason}</p>
        )}

        <ToolSubmitBar
          submitting={submitting}
          disabled={!canSubmit || blocked}
          label="开始重绘"
          creditLabel={creditLabel ?? undefined}
          settings={
            <ToolSettingsPopover
              open={settings.settingsOpen}
              onToggle={settings.toggleSettings}
              ratio={settings.ratio}
              onRatioChange={settings.setRatio}
              resolution={settings.resolution}
              onResolutionChange={settings.setResolution}
              capabilityId={CAPABILITY}
              showRatio
              showResolution
              modelPicker={
                <ModelPicker
                  capability={CAPABILITY}
                  requiredInputs={REQUIRED_INPUTS}
                  options={{
                    ratio: settings.ratio,
                    resolution: settings.resolution,
                  }}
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
