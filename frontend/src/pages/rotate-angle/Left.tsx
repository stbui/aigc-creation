import {
  ModelPicker,
  PRODUCT_TOOL_DROPZONE,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  productSourceUploadPreview,
} from './components';
import { CAPABILITY, SOURCE_LABEL } from './constants';
import type { RotateAngleController } from './hooks';
import { RotateAngleSettingsCard } from './SettingsCard';

const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)]',
  'min-[901px]:pr-1 max-[901px]:block max-[901px]:h-auto max-[901px]:gap-2.5',
].join(' ');
const FORM_CARD_CLASSES = [
  'flex h-full min-h-0 flex-col',
  'max-[901px]:block max-[901px]:h-auto',
].join(' ');
const FORM_SCROLL_CLASSES = [
  'grid min-h-0 flex-1 content-start gap-3 overflow-y-auto',
  'min-[901px]:gap-2.5 max-[901px]:mb-3 max-[901px]:flex-none max-[901px]:overflow-visible',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');

interface RotateAngleLeftProps {
  controller: RotateAngleController;
}

/** 旋转角度左栏：上传、模式预览、角度参数、高级设置与提交。 */
export function RotateAngleLeft({ controller }: RotateAngleLeftProps) {
  const { slots } = controller;
  const previewImage = slots.images[0]?.url ?? null;

  return (
    <aside className={LEFT_PANE_CLASSES}>
      <div className={FORM_CARD_CLASSES}>
        <div className={FORM_SCROLL_CLASSES}>
          <ToolUploadCard
            upload={{
              ...controller.upload,
              dropzoneClassName: PRODUCT_TOOL_DROPZONE,
            }}
            images={slots.images}
            uploading={slots.uploading}
            allowedAccept={slots.allowedAccept}
            renderUploadPreview={productSourceUploadPreview(SOURCE_LABEL)}
            onFiles={(files) => void slots.uploadFiles(files)}
            onOpenLibrary={slots.library.openLibrary}
            onOpenMobile={() => slots.setMobileOpen(true)}
            onRemove={slots.removeImage}
            onPreview={(image) => controller.setPreviewUrl(image.url)}
          />

          <RotateAngleSettingsCard
            tab={controller.tab}
            onTabChange={controller.setTab}
            yaw={controller.yaw}
            pitch={controller.pitch}
            zoom={controller.zoom}
            previewImage={previewImage}
            onYawChange={controller.setYaw}
            onPitchChange={controller.setPitch}
            onZoomChange={controller.setZoom}
            onReset={controller.resetAngles}
          />
        </div>

        {controller.blocked &&
          controller.unavailableReason &&
          !controller.submitting && (
            <p className={SUBMIT_NOTICE_CLASSES} role="alert">
              {controller.unavailableReason}
            </p>
          )}

        <ToolSubmitBar
          submitting={controller.submitting}
          disabled={!controller.canSubmit || controller.blocked}
          label="立即生成"
          creditLabel={controller.creditLabel}
          onSubmit={() => void controller.submit()}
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
                  options={controller.settings}
                />
              }
            />
          }
        />
      </div>
    </aside>
  );
}
