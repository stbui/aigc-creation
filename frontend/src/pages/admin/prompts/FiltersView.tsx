import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
  type AppliedFilter,
} from './components';
import { ENABLED_OPTIONS, MODALITY_OPTIONS } from './constants';

const ALL_CATEGORY_VALUE = '__all_categories__';
const ALL_MODALITY_VALUE = '__all_modalities__';
const ALL_ENABLED_VALUE = '__all_enabled__';

interface FiltersViewProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  category: string | undefined;
  onCategoryChange: (value: string | undefined) => void;
  categories: string[];
  modality: string | undefined;
  onModalityChange: (value: string | undefined) => void;
  enabled: string | undefined;
  onEnabledChange: (value: string | undefined) => void;
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}

/**
 * 提示词筛选条：只同步已生效的筛选，分页不进地址栏。
 *
 * 分类 / 模态 / 状态下拉是离散枚举，改动即时生效；关键词是草稿，回车或点
 * 「查询」才提交。地址栏参数不可信：只接受本页下拉里真实存在的取值。
 */
export function FiltersView({
  keyword,
  onKeywordChange,
  category,
  onCategoryChange,
  categories,
  modality,
  onModalityChange,
  enabled,
  onEnabledChange,
  appliedChips,
  onApply,
  onReset,
}: FiltersViewProps) {
  const categoryOptions = categories.map((item) => ({ value: item, label: item }));

  return (
    <FilterBar>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按分类筛选"
          value={category ?? ALL_CATEGORY_VALUE}
          onChange={(value) =>
            onCategoryChange(value === ALL_CATEGORY_VALUE ? undefined : value)
          }
          options={[{ value: ALL_CATEGORY_VALUE, label: '全部分类' }, ...categoryOptions]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按适用模态筛选"
          value={modality ?? ALL_MODALITY_VALUE}
          onChange={(value) =>
            onModalityChange(value === ALL_MODALITY_VALUE ? undefined : value)
          }
          options={[{ value: ALL_MODALITY_VALUE, label: '全部模态' }, ...MODALITY_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按启用状态筛选"
          value={enabled ?? ALL_ENABLED_VALUE}
          onChange={(value) =>
            onEnabledChange(value === ALL_ENABLED_VALUE ? undefined : value)
          }
          options={[{ value: ALL_ENABLED_VALUE, label: '全部状态' }, ...ENABLED_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-56"
          ariaLabel="按提示词标题或内容搜索"
          placeholder="标题 / 内容 / 标签"
          value={keyword}
          onChange={onKeywordChange}
          onEnter={onApply}
        />
        <FilterActions>
          <ActionButton variant="default" onClick={onApply}>
            查询
          </ActionButton>
          <ActionButton variant="secondary" onClick={onReset}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
