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
  controller: LocalRedrawController;
  upload: UploadSpec;
}

/** 局部重绘左栏：上传、逐区描述、模型设置与提交。 */
export function LocalRedrawLeft({ controller, upload }: LocalRedrawLeftProps) {
  const { uploads, sourceImage } = controller;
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
            onPreview={(image) => controller.setLightboxUrl(image.url)}
          />

          {sourceImage && <LocalRedrawAnnotationPanel {...controller.annotations} />}
        </div>

        {controller.blocked && controller.unavailableReason && !controller.submitting && (
          <p className={SUBMIT_NOTICE_CLASSES}>{controller.unavailableReason}</p>
        )}

        <ToolSubmitBar
          submitting={controller.submitting}
          disabled={!controller.canSubmit || controller.blocked}
          label="开始重绘"
          creditLabel={controller.creditLabel ?? undefined}
          settings={
            <ToolSettingsPopover
              open={controller.settingsOpen}
              onToggle={controller.toggleSettings}
              ratio={controller.ratio}
              onRatioChange={controller.setRatio}
              resolution={controller.resolution}
              onResolutionChange={controller.setResolution}
              capabilityId={CAPABILITY}
              showRatio
              showResolution
              modelPicker={
                <ModelPicker
                  capability={CAPABILITY}
                  requiredInputs={REQUIRED_INPUTS}
                  options={{
                    ratio: controller.ratio,
                    resolution: controller.resolution,
                  }}
                />
              }
            />
          }
          onSubmit={() => void controller.submit()}
        />
      </div>
    </aside>
  );
}
