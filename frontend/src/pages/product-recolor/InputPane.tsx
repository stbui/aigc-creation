import {
  ColorStudio,
  ModelPicker,
  PRODUCT_TOOL_DROPZONE,
  ToolCard,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  productSourceUploadPreview,
} from './components';
import { CAPABILITY, DEFAULT_COLOR, RECOLOR_COLOR_SWATCHES, SOURCE_LABEL, UPLOAD_SPEC } from './constants';
import type { useRecolor } from './hooks';

type RecolorState = ReturnType<typeof useRecolor>;

interface InputPaneProps {
  input: RecolorState['input'];
  slots: RecolorState['slots'];
  onPreview: (url: string) => void;
}

const upload = { ...UPLOAD_SPEC, dropzoneClassName: PRODUCT_TOOL_DROPZONE };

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

export function InputPane({ input, slots, onPreview }: InputPaneProps) {
  return (
    <aside className={LEFT_PANE_CLASSES}>
      <div className={FORM_CARD_CLASSES}>
        <div className={FORM_SCROLL_CLASSES}>
          <ToolUploadCard
            upload={upload}
            images={slots.images}
            uploading={slots.uploading}
            allowedAccept={slots.allowedAccept}
            renderUploadPreview={productSourceUploadPreview(SOURCE_LABEL)}
            onFiles={(files) => void slots.uploadFiles(files)}
            onOpenLibrary={slots.library.openLibrary}
            onOpenMobile={() => slots.setMobileOpen(true)}
            onRemove={slots.removeImage}
            onPreview={(image) => onPreview(image.url)}
          />
          <ToolCard title="商品颜色" dense titleGap className="max-[901px]:min-h-[132px]">
            <ColorStudio
              options={RECOLOR_COLOR_SWATCHES}
              value={input.color}
              onChange={input.setColor}
              customColor={input.customColor}
              onCustomColor={input.setCustomColor}
              allowAlpha={false}
              clearLabel="无填充"
              onClear={() => input.setColor(DEFAULT_COLOR)}
              ariaLabel="商品颜色"
            />
          </ToolCard>
        </div>
        {input.unavailableReason && (
          <p className={SUBMIT_NOTICE_CLASSES} role="alert">
            {input.unavailableReason}
          </p>
        )}
        <ToolSubmitBar
          label="立即换色"
          creditLabel={input.creditLabel}
          submitting={input.submitting}
          disabled={input.disabled}
          onSubmit={input.onSubmit}
          settings={
            <ToolSettingsPopover
              open={input.settingsOpen}
              onToggle={input.toggleSettings}
              ratio={input.settings.ratio}
              onRatioChange={input.setRatio}
              resolution={input.settings.resolution}
              onResolutionChange={input.setResolution}
              capabilityId={CAPABILITY}
              showRatio
              showResolution
              modelPicker={<ModelPicker capability={CAPABILITY} options={input.settings} />}
            />
          }
        />
      </div>
    </aside>
  );
}
