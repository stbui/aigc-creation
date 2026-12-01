import { Sparkles } from 'lucide-react';

import { SectionCard } from '../ui';
import { REQUIRED_MARK, ProductFieldsGrid } from './ProductFieldsGrid';
import { ProductDescriptionField } from './ProductDescriptionField';
import { ProductImageField, type ProductImageFieldProps } from './ProductImageField';

// 兼容既有导入路径：各组件已拆分至独立文件
export { ProductFieldsGrid, REQUIRED_MARK } from './ProductFieldsGrid';
export type { ProductFieldsGridProps } from './ProductFieldsGrid';
export { ProductDescriptionField } from './ProductDescriptionField';
export type { ProductDescriptionFieldProps } from './ProductDescriptionField';
export { ProductImageField } from './ProductImageField';
export type { ProductImageFieldProps } from './ProductImageField';

export interface ProductFormSectionProps extends ProductImageFieldProps {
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
  maxLength: number;
  /** 描述文本域行数；商品主图与商品详情高度不同 */
  descriptionRows?: number;
  /** 追加在表单卡组之后的板块（如自定义配置 / 包含模块） */
  extra?: React.ReactNode;
}

/**
 * 商品信息卡组：商品图 / 生成设置 / 商品描述三张独立卡片。
 *
 * 商品主图与商品详情共用；差异只剩上传上限来源、文本域高度与追加板块。
 * 上传卡不传标题（`ImageUploadHeader` 自带），另两张卡片的标题与右侧动作
 * 由 `SectionCard` 的标题行承担，组内组件只渲染内容。
 */
export function ProductFormSection({
  images,
  max,
  uploading,
  onFiles,
  onRemove,
  onOpenLibrary,
  onOpenMobile,
  limitError,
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
  maxLength,
  descriptionRows,
  extra,
}: ProductFormSectionProps) {
  return (
    <>
      <SectionCard>
        <ProductImageField
          images={images}
          max={max}
          uploading={uploading}
          onFiles={onFiles}
          onRemove={onRemove}
          onOpenLibrary={onOpenLibrary}
          onOpenMobile={onOpenMobile}
          limitError={limitError}
        />
      </SectionCard>

      <SectionCard
        title={
          <>
            {REQUIRED_MARK}生成设置
          </>
        }
      >
        <ProductFieldsGrid
          productName={productName}
          onProductNameChange={onProductNameChange}
          brand={brand}
          onBrandChange={onBrandChange}
          platform={platform}
          onPlatformChange={onPlatformChange}
          language={language}
          onLanguageChange={onLanguageChange}
          showTitle={false}
        />
      </SectionCard>

      <SectionCard
        title={
          <>
            {REQUIRED_MARK}商品描述
          </>
        }
        extra={
          <button
            type="button"
            className="pk-ai-btn u-font-12 u-py-4 u-px-10"
            disabled={analyzing}
            onClick={onAnalyze}
          >
            <Sparkles size={12} />
            <span>{analyzing ? '分析中…' : 'AI分析'}</span>
          </button>
        }
      >
        <ProductDescriptionField
          value={description}
          onChange={onDescriptionChange}
          onExpand={onExpandDescription}
          maxLength={maxLength}
          rows={descriptionRows}
        />
      </SectionCard>

      {extra}
    </>
  );
}
