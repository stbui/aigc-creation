import { Input, Select, SelectTrigger, SelectValue, SelectContent, SelectGroup, SelectItem } from '../ui';
import { MAX_PRODUCT_NAME_LEN } from '../lib/constants';
import { languageOptions, platformOptions } from '../lib/optionSets';

/** 必填星号；商品名称与标题共用同一枚，字重与色值只在 `.pk-required-mark` 定义 */
export const REQUIRED_MARK = <i className="pk-required-mark u-font-14">*</i>;

export interface ProductFieldsGridProps {
  productName: string;
  onProductNameChange: (value: string) => void;
  brand: string;
  onBrandChange: (value: string) => void;
  platform: string;
  onPlatformChange: (value: string) => void;
  language: string;
  onLanguageChange: (value: string) => void;
  /** 必填星号与占位文案；爆款复刻的名称 / 品牌均为选填 */
  required?: boolean;
  /** 是否渲染「生成设置」小标题；外层已有标题时传 false */
  showTitle?: boolean;
}

/**
 * 商品基础字段：名称 / 品牌 / 平台 / 语言。
 *
 * 商品主图、商品详情、爆款复刻三页共用同一套 `.pk-field` 结构，
 * 避免同一组字段在三个页面各写一份并与选项集漂移。
 */
export function ProductFieldsGrid({
  productName,
  onProductNameChange,
  brand,
  onBrandChange,
  platform,
  onPlatformChange,
  language,
  onLanguageChange,
  required = true,
  showTitle = true,
}: ProductFieldsGridProps) {
  const mark = required ? REQUIRED_MARK : null;
  const grid = (
    <div className="pk-form-grid">
      <label className="pk-field">
        <span className="pk-field-label">{mark}商品名称</span>
        <Input
          value={productName}
          maxLength={MAX_PRODUCT_NAME_LEN}
          placeholder={required ? '* 请输入商品名称' : '请输入商品名称'}
          onChange={(event) => onProductNameChange(event.target.value)}
        />
      </label>
      <label className="pk-field">
        <span className="pk-field-label">品牌（选填）</span>
        <Input
          value={brand}
          maxLength={MAX_PRODUCT_NAME_LEN}
          placeholder={required ? '请输入品牌（选填）' : '请输入品牌'}
          onChange={(event) => onBrandChange(event.target.value)}
        />
      </label>
      {/* Select 不用 <label> 包裹: label 会把点击转发给内部 input, 导致下拉打开即关闭 */}
      <Select value={platform} onValueChange={(next) => onPlatformChange(String(next))}>
        <SelectTrigger aria-label="平台" className="w-full">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {platformOptions().map((option) => (
              <SelectItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Select value={language} onValueChange={(next) => onLanguageChange(String(next))}>
        <SelectTrigger aria-label="语言" className="w-full">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {languageOptions().map((option) => (
              <SelectItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );

  // 独立成卡时标题由外层 `SectionCard` 承担，这里不再重复渲染分组标题
  if (!showTitle) return grid;

  return (
    <div className="grid gap-4">
      <strong className="text-sm leading-[22px] font-bold text-foreground">{mark}生成设置</strong>
      {grid}
    </div>
  );
}
