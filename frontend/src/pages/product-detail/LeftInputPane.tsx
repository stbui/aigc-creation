import { DETAIL_CAPABILITY } from './api';
import type { PublicModelGroup } from './components';
import { ProductFormSection, ToolGenerationSubmitBar, ToolTypeTabs } from './components';
import { MAX_DESC_LEN } from './constants';
import { SectionPicker } from './SectionPicker';
import type { UploadedImage } from './hooks';

/**
 * 商品详情图工作台左栏：业务类型 tab + 表单区 + 包含模块 + 提交栏。
 *
 * 表单、上传与提交的状态全部在 `page.tsx`，这里只负责左栏结构与事件转发。
 * 商品图 + 基础字段 + 描述由共享 `ProductFormSection` 渲染，提交区由共享
 * `ToolGenerationSubmitBar` 渲染 —— 本页只声明差异（不可提交提示）。
 */
export interface LeftInputPaneProps {
  // ── 上传 ──
  images: UploadedImage[];
  /** 当前模型能力合同允许的图片数（已与页面上限取较小值） */
  max: number;
  /** 已选素材超过模型上限时的可读原因 */
  limitError?: string | null;
  uploading: boolean;
  onFiles: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;

  // ── 生成设置 ──
  productName: string;
  onProductNameChange: (value: string) => void;
  brand: string;
  onBrandChange: (value: string) => void;
  platform: string;
  onPlatformChange: (value: string) => void;
  language: string;
  onLanguageChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  analyzing: boolean;
  onAnalyze: () => void;
  onExpandDescription: () => void;

  // ── 包含模块 ──
  sections: string[];
  onToggleSection: (value: string) => void;

  // ── 高级设置 ──
  settingsOpen: boolean;
  onToggleSettings: () => void;
  ratio: string;
  onRatioChange: (value: string) => void;
  resolution: string;
  onResolutionChange: (value: string) => void;
  /** 所选模型的画质档位合同；提供时禁用不支持的档位 */
  resolutionValues?: readonly unknown[] | null;
  onModelQuoteChange: (credits: number | null) => void;
  onModelChange?: (model: PublicModelGroup | null) => void;

  // ── 提交 ──
  generating: boolean;
  /** 未登录时的按钮文案；传了即启用登录墙 */
  guestLabel?: string;
  submitDisabled: boolean;
  /** 不可提交原因（能力下线 / 无可用线路），由页面按登录态决定是否展示 */
  submitHint?: string;
  creditLabel?: string | null;
  onSubmit: () => void;
}

export function LeftInputPane({
  images,
  max,
  limitError,
  uploading,
  onFiles,
  onRemove,
  onOpenLibrary,
  onOpenMobile,
  productName,
  onProductNameChange,
  brand,
  onBrandChange,
  platform,
  onPlatformChange,
  language,
  onLanguageChange,
  description,
  onDescriptionChange,
  analyzing,
  onAnalyze,
  onExpandDescription,
  sections,
  onToggleSection,
  settingsOpen,
  onToggleSettings,
  ratio,
  onRatioChange,
  resolution,
  onResolutionChange,
  resolutionValues,
  onModelQuoteChange,
  onModelChange,
  generating,
  guestLabel,
  submitDisabled,
  submitHint,
  creditLabel,
  onSubmit,
}: LeftInputPaneProps) {
  return (
    <aside
      className={[
        // 原 .pk-input-pane：432 定宽 / 撑满轨道 / 纵向 flex；页面覆盖 gap 为 0
        'flex h-full w-[432px] min-h-0 min-w-0 flex-col gap-0',
        // ≤900px 单列文档流：宽度跟随轨道、高度按内容自然增高
        'max-[900px]:h-auto max-[900px]:w-full max-[900px]:min-h-[auto]',
      ].join(' ')}
    >
      <ToolTypeTabs active="product-detail" />

      <div className="relative grid min-h-0 flex-1 content-start gap-[var(--space-10)] overflow-y-auto max-[900px]:overflow-visible">
        <ProductFormSection
          images={images}
          max={max}
          limitError={limitError}
          uploading={uploading}
          onFiles={onFiles}
          onRemove={onRemove}
          onOpenLibrary={onOpenLibrary}
          onOpenMobile={onOpenMobile}
          productName={productName}
          onProductNameChange={onProductNameChange}
          brand={brand}
          onBrandChange={onBrandChange}
          platform={platform}
          onPlatformChange={onPlatformChange}
          language={language}
          onLanguageChange={onLanguageChange}
          description={description}
          onDescriptionChange={onDescriptionChange}
          analyzing={analyzing}
          onAnalyze={onAnalyze}
          onExpandDescription={onExpandDescription}
          maxLength={MAX_DESC_LEN}
          descriptionRows={3}
        />

        <SectionPicker selected={sections} onToggle={onToggleSection} />
      </div>

      {/* 高级设置 + 提交 (sticky 底部) */}
      <ToolGenerationSubmitBar
        capability={DETAIL_CAPABILITY}
        generating={generating}
        disabled={submitDisabled}
        guestLabel={guestLabel}
        creditLabel={creditLabel}
        hint={
          submitHint ? (
            <span className="m-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)] px-[var(--space-10)] py-[var(--space-6)] leading-5 text-[color:var(--warn-text)]">
              {submitHint}
            </span>
          ) : undefined
        }
        settingsOpen={settingsOpen}
        onToggleSettings={onToggleSettings}
        ratio={ratio}
        onRatioChange={onRatioChange}
        resolution={resolution}
        onResolutionChange={onResolutionChange}
        resolutionValues={resolutionValues}
        onModelQuoteChange={onModelQuoteChange}
        onModelChange={onModelChange}
        onSubmit={onSubmit}
      />
    </aside>
  );
}
