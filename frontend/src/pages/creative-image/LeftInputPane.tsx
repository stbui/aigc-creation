import { X } from 'lucide-react';

import { useStore, type CreationDraftStore } from './hooks';
import { MAX_REF_IMAGES } from './constants';
import { SectionCard, ToolGenerationSubmitBar } from './components';
import type { ToolAsset } from './components';
import { PromptField } from './PromptField';
import { UploadSection } from './UploadSection';

interface LeftInputPaneProps {
  capability: string;
  capabilityLabel: string;
  images: ToolAsset[];
  uploading: boolean;
  onUploadFiles: (files: FileList | File[]) => void | Promise<void>;
  onRemoveImage: (id: string) => void;
  onMoveImage: (index: number, direction: -1 | 1) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  draft: CreationDraftStore;
  onPolish: () => void;
  onImageToPrompt: () => void;
  onExpandPrompt: () => void;
  generating: boolean;
  submitDisabled: boolean;
  creditLabel: string | null;
  unavailableReason: string | null;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onModelQuoteChange: (credits: number | null) => void;
  onSubmit: () => void;
}

/**
 * 左栏输入区：标题、参考图上传、创作提示词与底部提交区。
 *
 * 本栏订阅创作草稿，上传与提交由 `page.tsx` 处理；
 * 提交区走共享 `ToolGenerationSubmitBar`，本页只保留提示词与登录墙文案。
 */
export function LeftInputPane({
  capability,
  capabilityLabel,
  images,
  uploading,
  onUploadFiles,
  onRemoveImage,
  onMoveImage,
  onOpenLibrary,
  onOpenMobile,
  draft,
  onPolish,
  onImageToPrompt,
  onExpandPrompt,
  generating,
  submitDisabled,
  creditLabel,
  unavailableReason,
  settingsOpen,
  onToggleSettings,
  onModelQuoteChange,
  onSubmit,
}: LeftInputPaneProps) {
  const ratio = useStore(draft, (state) => state.ratio);
  const resolution = useStore(draft, (state) => state.resolution);
  const setRatio = useStore(draft, (state) => state.setRatio);
  const setResolution = useStore(draft, (state) => state.setResolution);

  return (
    <aside className="pk-input-pane">
      <div className="pk-form-card">
        {/* 窄屏标题头 (桌面 display:none 实拍确认) */}
        <div className="hidden max-[900px]:mb-3 max-[900px]:block">
          <span className="text-sm leading-[13px] font-bold text-[color:var(--wb-text)]">
            {capabilityLabel}
          </span>
          <h1 className="mx-0 mt-2 mb-0 text-base leading-[22px] font-bold text-[color:var(--wb-text)]">
            输入提示词，直接生成图片
          </h1>
        </div>

        <div className="pk-form-scroll">
          <SectionCard>
            <UploadSection
              images={images}
              maxImages={MAX_REF_IMAGES}
              uploading={uploading}
              onUploadFiles={onUploadFiles}
              onRemoveImage={onRemoveImage}
              onMoveImage={onMoveImage}
              onOpenLibrary={onOpenLibrary}
              onOpenMobile={onOpenMobile}
            />
          </SectionCard>

          <PromptField
            draft={draft}
            onPolish={onPolish}
            onImageToPrompt={onImageToPrompt}
            onExpand={onExpandPrompt}
          />
        </div>

        <ToolGenerationSubmitBar
          capability={capability}
          generating={generating}
          disabled={submitDisabled}
          guestLabel="登录免费生成"
          creditLabel={creditLabel}
          className="mt-auto flex flex-col gap-4 bg-[var(--page-bg)] pt-4 max-[900px]:gap-2 max-[900px]:px-4 max-[900px]:pt-3"
          notice={
            unavailableReason && !generating ? (
              <p className="tool-submit-notice tool-submit-notice-error">{unavailableReason}</p>
            ) : null
          }
          settingsOpen={settingsOpen}
          onToggleSettings={onToggleSettings}
          ratio={ratio}
          onRatioChange={setRatio}
          resolution={resolution}
          onResolutionChange={setResolution}
          onModelQuoteChange={onModelQuoteChange}
          settingsProps={{
            popoverRole: 'dialog',
            popoverAriaLabel: '高级设置',
            header: (
              <div className="mb-4 flex min-h-5 items-center justify-between gap-3">
                <h2 className="m-0 text-base leading-5 font-bold text-[color:var(--text-2)]">
                  高级设置
                </h2>
                <button
                  type="button"
                  className="grid size-6 cursor-pointer place-items-center border-0 bg-transparent p-0 text-[color:var(--text-4)] hover:text-foreground"
                  aria-label="关闭高级设置"
                  title="关闭"
                  onClick={() => onToggleSettings()}
                >
                  <X size={18} />
                </button>
              </div>
            ),
          }}
          onSubmit={onSubmit}
        />
      </div>
    </aside>
  );
}
