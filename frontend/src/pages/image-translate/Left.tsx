import {
  ModelPicker,
  PRODUCT_TOOL_DROPZONE,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToolCard,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolSwitch,
  ToolUploadCard,
  productSourceUploadPreview,
  type UploadSpec,
} from './components';
import { CAPABILITY, SOURCE_LABEL } from './constants';
import type { ImageTranslateController } from './hooks';

const LEFT_PANE_CLASSES = [
  'flex h-full min-h-0 min-w-0 w-full flex-col gap-[var(--space-10)]',
  'min-[901px]:pr-1 max-[901px]:block max-[901px]:h-auto',
].join(' ');
const FORM_SCROLL_CLASSES = [
  'grid min-h-0 flex-1 content-start gap-2.5 overflow-y-auto',
  'max-[901px]:mb-3 max-[901px]:gap-3 max-[901px]:overflow-visible',
].join(' ');
const SUBMIT_NOTICE_CLASSES = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]',
].join(' ');

interface ImageTranslateLeftProps {
  controller: ImageTranslateController;
  upload: UploadSpec;
}

/** 图片翻译左栏：上传、目标语言、主体保护、画质设置与提交。 */
export function ImageTranslateLeft({
  controller,
  upload,
}: ImageTranslateLeftProps) {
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

        <ToolCard title="翻译语言" dense>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] leading-[17.5px] text-[color:var(--wb-text)]">
              目标语言
            </span>
            <Select
              value={controller.targetLang}
              onValueChange={(next) => controller.setTargetLang(String(next))}
            >
              <SelectTrigger aria-label="目标语言" className="w-full text-[13px]">
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {controller.languages.map((language) => (
                    <SelectItem
                      key={String(language.value)}
                      value={String(language.value)}
                    >
                      {language.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <ToolSwitch
            label="保护商品主体"
            checked={controller.protect}
            onChange={controller.setProtect}
          />
        </ToolCard>
      </div>

      {controller.blocked &&
        controller.unavailableReason &&
        !controller.submitting && (
          <p className={SUBMIT_NOTICE_CLASSES} role="alert">{controller.unavailableReason}</p>
        )}

      <ToolSubmitBar
        label="立即翻译"
        creditLabel={controller.creditLabel}
        submitting={controller.submitting}
        disabled={!controller.canSubmit || controller.blocked}
        onSubmit={() => void controller.submit()}
        settings={
          <ToolSettingsPopover
            open={controller.settingsOpen}
            onToggle={controller.toggleSettings}
            resolution={controller.resolution}
            onResolutionChange={controller.setResolution}
            capabilityId={CAPABILITY}
            showRatio={false}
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
