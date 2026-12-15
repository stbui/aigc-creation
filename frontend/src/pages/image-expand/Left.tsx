import {
  ModelPicker,
  PRODUCT_TOOL_DROPZONE,
  PositionGrid,
  SectionCard,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  productSourceUploadPreview,
  type UploadSpec,
} from './components';
import { CAPABILITY, QUICK_PERCENTS, SOURCE_LABEL } from './constants';
import type { ImageExpandController } from './hooks';

const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)]',
  'min-[901px]:pr-1 max-[901px]:block max-[901px]:h-auto',
].join(' ');
const FORM_SCROLL_CLASSES = [
  'relative grid min-h-0 flex-1 content-start gap-3 overflow-y-auto',
  'min-[901px]:gap-2.5 max-[901px]:mb-3 max-[901px]:flex-none max-[901px]:overflow-visible',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');
const CONFIG_CARD_CLASSES = 'gap-3 px-4 py-3.5 max-[901px]:p-3.5';
const CONFIG_CARD_HEADER_CLASSES = 'max-[901px]:mb-3';
const CONFIG_CARD_TITLE_CLASSES = 'max-[901px]:leading-5';
const CONFIG_CARD_CONTENT_CLASSES = 'gap-3';

interface ImageExpandLeftProps {
  controller: ImageExpandController;
  upload: UploadSpec;
}

/** 智能扩图左栏：上传、原图占比、原图位置、画质设置与提交。 */
export function ImageExpandLeft({
  controller,
  upload,
}: ImageExpandLeftProps) {
  const { slots } = controller;

  return (
    <aside className={LEFT_PANE_CLASSES}>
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

        <SectionCard
          title="原图占比"
          className={CONFIG_CARD_CLASSES}
          headerClassName={CONFIG_CARD_HEADER_CLASSES}
          titleClassName={CONFIG_CARD_TITLE_CLASSES}
          contentClassName={CONFIG_CARD_CONTENT_CLASSES}
        >
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="原图占比">
            {QUICK_PERCENTS.map((percent) => {
              const active = percent === controller.occupy;
              return (
                <button
                  key={percent}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`box-border h-7 min-w-10 cursor-pointer rounded-[7px] border px-2.5 text-xs leading-[26px] ${
                    active
                      ? 'border-[var(--tool-border-brand-5)] bg-[var(--wb-flow-income-bg)] font-semibold text-brand'
                      : 'border-[var(--border-1)] bg-card text-[color:var(--tool-text-1)]'
                  }`}
                  onClick={() => controller.selectOccupy(percent)}
                >
                  {percent}%
                </button>
              );
            })}
            <label className="box-border h-7 w-[72px] overflow-hidden rounded-[7px] border border-[var(--border-1)] bg-card text-xs leading-[26px] text-[color:var(--tool-text-1)] has-[input[aria-invalid=true]]:border-[var(--tool-border-danger)] has-[input[aria-invalid=true]]:shadow-[var(--ring-danger)]">
              <span className="sr-only">自定义占比</span>
              <input
                className="box-border size-full border-0 px-[9px] text-[color:var(--text-body)] outline-0 placeholder:text-[color:var(--text-8)]"
                aria-label="自定义占比"
                value={controller.occupyText}
                placeholder="1-99%"
                inputMode="numeric"
                min={1}
                max={99}
                aria-invalid={!controller.occupyValid}
                onChange={(event) =>
                  controller.setOccupyText(
                    event.target.value.replace(/[^\d]/g, ''),
                  )
                }
                onBlur={controller.commitOccupy}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') controller.commitOccupy();
                }}
              />
            </label>
          </div>
          {!controller.occupyValid && (
            <p
              className="mx-0 mt-0 mb-0 text-xs leading-4 text-[color:var(--tool-text-danger)]"
              role="alert"
            >
              请输入 1-99 之间的整数占比
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="原图位置"
          className={CONFIG_CARD_CLASSES}
          headerClassName={CONFIG_CARD_HEADER_CLASSES}
          titleClassName={CONFIG_CARD_TITLE_CLASSES}
          contentClassName={CONFIG_CARD_CONTENT_CLASSES}
        >
          <PositionGrid
            value={controller.position}
            onChange={controller.setPosition}
          />
        </SectionCard>
      </div>

      {controller.blocked &&
        controller.unavailableReason &&
        !controller.submitting && (
          <p className={SUBMIT_NOTICE_CLASSES} role="alert">{controller.unavailableReason}</p>
        )}

      <ToolSubmitBar
        submitting={controller.submitting}
        disabled={!controller.canSubmit || controller.blocked}
        label="立即扩图"
        creditLabel={controller.creditLabel}
        onSubmit={() => void controller.submit()}
        settings={
          <ToolSettingsPopover
            open={controller.settingsOpen}
            onToggle={controller.toggleSettings}
            ratio={controller.ratio}
            onRatioChange={controller.changeRatio}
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
    </aside>
  );
}
