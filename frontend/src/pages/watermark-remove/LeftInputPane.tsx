import type { ReactNode } from 'react';

import {
  ModelPicker,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  type PublicModelGroup,
  type SettingsSpec,
  type ToolAsset,
  type UploadSpec,
  type WatermarkMaskRegion,
} from './components';
import { AnnotationPanel } from './AnnotationPanel';
import { UploadPreview } from './UploadPreview';

/**
 * 去除水印页左栏：上传卡 → 水印标记 → 提交区（sticky 底部）。
 *
 * 页面持有遮罩、报价与提交状态；本组件只负责左栏结构与事件转发。
 */
export interface LeftInputPaneProps {
  upload: UploadSpec | null;
  images: ToolAsset[];
  uploading: boolean;
  allowedAccept: string;
  sourceImage: ToolAsset | null;
  regions: WatermarkMaskRegion[];
  onRemoveRegion: (id: number) => void;
  onFiles: (files: FileList | File[]) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  onRemove: (id: string) => void;
  onPreview: (image: ToolAsset) => void;
  blocked: boolean;
  unavailableReason?: string | null;
  submitting: boolean;
  canSubmit: boolean;
  submitLabel: string;
  creditLabel?: string;
  hint?: ReactNode;
  capability: string;
  requiredInputs: readonly string[];
  settings?: SettingsSpec;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  ratio: string;
  onRatioChange: (value: string) => void;
  resolution: string;
  onResolutionChange: (value: string) => void;
  /**
   * 报价参数对象。必须与 `useWatermarkPricing` 计算报价指纹时用的是同一份，
   * 否则选择器上报的指纹与页面判据对不上，主按钮会一直禁用。
   */
  quoteOptions: Record<string, unknown>;
  onModelQuoteChange?: (credits: number | null) => void;
  onQuoteFingerprintChange?: (fingerprint: string) => void;
  onModelChange?: (model: PublicModelGroup | null) => void;
  onSubmit: () => void;
}

export function LeftInputPane({
  upload,
  images,
  uploading,
  allowedAccept,
  sourceImage,
  regions,
  onRemoveRegion,
  onFiles,
  onOpenLibrary,
  onOpenMobile,
  onRemove,
  onPreview,
  blocked,
  unavailableReason,
  submitting,
  canSubmit,
  submitLabel,
  creditLabel,
  hint,
  capability,
  requiredInputs,
  settings,
  settingsOpen,
  onToggleSettings,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  quoteOptions,
  onModelQuoteChange,
  onQuoteFingerprintChange,
  onModelChange,
  onSubmit,
}: LeftInputPaneProps) {
  const pane = (
    <aside
      data-testid="watermark-input-pane"
      className="flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)] max-[900px]:h-auto"
    >
      <div className="flex h-auto! min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 content-start gap-[var(--space-10)] overflow-y-auto max-[900px]:overflow-visible">
          {upload && (
            <ToolUploadCard
              upload={upload}
              images={images}
              uploading={uploading}
              allowedAccept={allowedAccept}
              renderUploadPreview={(uploads, controls) => {
                const image = uploads[0];
                if (!image) return null;
                return (
                  <UploadPreview
                    image={image}
                    uploading={controls.uploading}
                    onPreview={() => controls.preview(image)}
                    onRemove={() => controls.remove(image.id)}
                    onOpen={controls.open}
                  />
                );
              }}
              onFiles={onFiles}
              onOpenLibrary={onOpenLibrary}
              onOpenMobile={onOpenMobile}
              onRemove={onRemove}
              onPreview={onPreview}
            />
          )}
          {images.length > 0 && (
            <AnnotationPanel
              regions={regions}
              sourceImage={sourceImage}
              onRemove={onRemoveRegion}
            />
          )}
        </div>

        {blocked && unavailableReason && !submitting && (
          <p className="m-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)] px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]">
            {unavailableReason}
          </p>
        )}

        <ToolSubmitBar
          submitting={submitting}
          disabled={!canSubmit || blocked}
          label={submitLabel}
          creditLabel={creditLabel}
          hint={hint}
          settings={
            <ToolSettingsPopover
              open={settingsOpen}
              onToggle={onToggleSettings}
              ratio={ratio}
              onRatioChange={onRatioChange}
              resolution={resolution}
              onResolutionChange={onResolutionChange}
              capabilityId={capability}
              showRatio={Boolean(settings?.ratio)}
              showResolution={Boolean(settings?.resolution)}
              modelPicker={
                <ModelPicker
                  capability={capability}
                  requiredInputs={requiredInputs}
                  options={quoteOptions}
                  onQuoteChange={onModelQuoteChange}
                  onQuoteFingerprintChange={onQuoteFingerprintChange}
                  onModelChange={onModelChange}
                />
              }
            />
          }
          onSubmit={onSubmit}
        />
      </div>
    </aside>
  );

  return pane;
}
