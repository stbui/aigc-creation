import {
  ModelPicker,
  PillOptions,
  PRODUCT_TOOL_DROPZONE,
  ToolCard,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  productSourceUploadPreview,
  type UploadSpec,
} from './components';
import {
  CAPABILITY,
  MODE_OPTIONS,
  MODE_PILLS,
  NOTE_MAX_LENGTH,
  NOTE_TEXTAREA,
  RETOUCH_CARD,
  SOURCE_LABEL,
} from './constants';
import type { ProductRetouchController } from './hooks';

const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)]',
  'min-[901px]:pr-1 max-[901px]:block max-[901px]:h-max',
].join(' ');
const FORM_CARD_CLASSES =
  'flex h-full min-h-0 flex-col max-[901px]:block max-[901px]:h-auto';
const FORM_SCROLL_CLASSES = [
  'grid min-h-0 flex-1 content-start gap-3 overflow-y-auto',
  'min-[901px]:gap-2.5 max-[901px]:mb-3 max-[901px]:flex-none max-[901px]:overflow-visible',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');

interface ProductRetouchLeftProps {
  controller: ProductRetouchController;
  upload: UploadSpec;
}

/** 产品精修左栏：上传、精修模式、补充要求、模型设置与提交。 */
export function ProductRetouchLeft({
  controller,
  upload,
}: ProductRetouchLeftProps) {
  const { slots } = controller;

  return (
    <aside className={LEFT_PANE_CLASSES}>
      <div className={FORM_CARD_CLASSES}>
        <div className={FORM_SCROLL_CLASSES}>
          <ToolUploadCard
            upload={{
              ...upload,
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

          <ToolCard title="精修模式" className={RETOUCH_CARD}>
            <div className={MODE_PILLS}>
              <PillOptions
                options={MODE_OPTIONS}
                value={controller.mode}
                onChange={controller.setMode}
                ariaLabel="精修模式"
              />
            </div>
          </ToolCard>

          <ToolCard title="补充要求（选填）" className={RETOUCH_CARD}>
            <textarea
              className={NOTE_TEXTAREA}
              maxLength={NOTE_MAX_LENGTH}
              value={controller.note}
              placeholder="如：去掉电镀件上的指纹，让皮革看起来更有光泽"
              onChange={(event) => controller.setNote(event.target.value)}
            />
          </ToolCard>
        </div>

        {controller.blocked &&
          controller.unavailableReason &&
          !controller.submitting && (
            <p className={SUBMIT_NOTICE_CLASSES}>{controller.unavailableReason}</p>
          )}

        <ToolSubmitBar
          submitting={controller.submitting}
          disabled={!controller.canSubmit || controller.blocked}
          label="立即生成"
          creditLabel={controller.creditLabel}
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
                  requiredInputs={[]}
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
