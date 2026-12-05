import { useState } from 'react';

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

export function InputPane({ input, slots, onPreview }: InputPaneProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <aside className="pk-input-pane">
      <div className="pk-form-card">
        <div className="pk-form-scroll">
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
          <ToolCard title="商品颜色" dense titleGap className="max-[900px]:min-h-[132px]">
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
          <p className="tool-submit-notice tool-submit-notice-error">{input.unavailableReason}</p>
        )}
        <ToolSubmitBar
          label="立即换色"
          creditLabel={input.creditLabel}
          submitting={input.submitting}
          disabled={input.disabled}
          onSubmit={input.onSubmit}
          settings={
            <ToolSettingsPopover
              open={settingsOpen}
              onToggle={() => setSettingsOpen((open) => !open)}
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
