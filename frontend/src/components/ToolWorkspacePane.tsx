import type { ReactNode } from 'react';

import { ModelPicker } from './ModelPicker';
import { ToolSettingsPopover } from './ToolSettingsPopover';
import { ToolSubmitBar } from './ToolSubmitBar';
import { ToolUploadCard } from './ToolUploadCard';
import {
  ToolTrailingContext,
  type SettingsSpec,
  type ToolAsset,
  type ToolTrailingControl,
  type UploadPreviewControls,
  type UploadSpec,
} from './toolShellTypes';
import type { PublicModelGroup } from '../lib/models';

/**
 * 工具页左栏 —— SplitPanel 骨架的输入侧。
 *
 * 上传卡 → 业务卡 → 提交区（sticky 底部）→ 可选历史栏。状态与写操作由
 * `useToolWorkspace` 持有，本组件只负责渲染并转发事件；修图系页面共用同一份
 * 结构，页面差异只通过 props 注入。
 */
export interface ToolWorkspacePaneProps {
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

export function ToolWorkspacePane({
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
}: ToolWorkspacePaneProps) {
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
