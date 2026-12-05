import type { ReactNode } from 'react';

import {
  ModelPicker,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolTrailingContext,
  ToolUploadCard,
  type PublicModelGroup,
  type SettingsSpec,
  type ToolAsset,
  type ToolTrailingControl,
  type UploadPreviewControls,
  type UploadSpec,
} from './components';

/**
 * 去除水印页左栏：上传卡 → 水印标记 → 提交区（sticky 底部）→ 历史栏。
 *
 * 页面持有遮罩、报价与提交状态；本组件只负责左栏结构与事件转发。
 */
export interface LeftInputPaneProps {
  upload: UploadSpec | null;
  images: ToolAsset[];
  uploading: boolean;
  allowedAccept: string;
  renderUploadPreview?: (images: ToolAsset[], controls: UploadPreviewControls) => ReactNode;
  onFiles: (files: FileList | File[]) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  onRemove: (id: string) => void;
  onPreview: (image: ToolAsset) => void;
  businessPanel: ReactNode;
  history?: ReactNode;
  trailingControl?: ToolTrailingControl | null;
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
  renderUploadPreview,
  onFiles,
  onOpenLibrary,
  onOpenMobile,
  onRemove,
  onPreview,
  businessPanel,
  history,
  trailingControl,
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
  onModelQuoteChange,
  onQuoteFingerprintChange,
  onModelChange,
  onSubmit,
}: LeftInputPaneProps) {
  const pane = (
    <aside className="pk-input-pane w-full!">
      <div className="pk-form-card h-auto! min-h-0 flex-1">
        <div className="pk-form-scroll">
          {upload && (
            <ToolUploadCard
              upload={upload}
              images={images}
              uploading={uploading}
              allowedAccept={allowedAccept}
              renderUploadPreview={renderUploadPreview}
              onFiles={onFiles}
              onOpenLibrary={onOpenLibrary}
              onOpenMobile={onOpenMobile}
              onRemove={onRemove}
              onPreview={onPreview}
            />
          )}
          {businessPanel}
        </div>

        {blocked && unavailableReason && !submitting && (
          <p className="tool-submit-notice tool-submit-notice-error">{unavailableReason}</p>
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
                  options={{ ratio, resolution }}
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

      {history && (
        <div className={trailingControl?.collapsed ? 'contents' : 'h-[200px] min-h-0 flex-none'}>
          {history}
        </div>
      )}
    </aside>
  );

  return trailingControl ? (
    <ToolTrailingContext.Provider value={trailingControl}>{pane}</ToolTrailingContext.Provider>
  ) : (
    pane
  );
}
