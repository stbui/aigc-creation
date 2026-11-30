import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  SelectField,
  type AppliedFilter,
} from './components';
import { EFFECTIVE_OPTIONS, TYPE_OPTIONS } from './constants';
import type { AdminCampaign, CampaignType } from './types';

type Effective = AdminCampaign['effective'];

interface FiltersViewProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  type: CampaignType | undefined;
  onTypeChange: (value: CampaignType | undefined) => void;
  effective: Effective | undefined;
  onEffectiveChange: (value: Effective | undefined) => void;
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}

/**
 * 活动筛选条：只同步已生效的筛选，分页不进地址栏。
 *
 * 类型 / 生效状态下拉是离散枚举，改动即时生效；关键词是草稿，回车或点「查询」
 * 才提交。地址栏参数不可信：只接受本页下拉里真实存在的取值，否则会把非法枚举
 * 直接送到后端变成一次 400 —— 这个约束由 `useList` 在初始化时保证。
 */
export function FiltersView({
  keyword,
  onKeywordChange,
  type,
  onTypeChange,
  effective,
  onEffectiveChange,
  appliedChips,
  onApply,
  onReset,
}: FiltersViewProps) {
  return (
    <FilterBar>
      <ClearableField
        className="w-56"
        ariaLabel="按活动名称搜索"
        placeholder="活动名称"
        value={keyword}
        onChange={onKeywordChange}
        onEnter={onApply}
      />
      <SelectField
        className="w-32"
        ariaLabel="按类型筛选"
        clearLabel="全部类型"
        allowClear
        value={type}
        onChange={(value) => onTypeChange(value as CampaignType | undefined)}
        options={TYPE_OPTIONS}
      />
      <SelectField
        className="w-36"
        ariaLabel="按生效状态筛选"
        clearLabel="全部生效状态"
        allowClear
        value={effective}
        onChange={(value) => onEffectiveChange(value as Effective | undefined)}
        options={EFFECTIVE_OPTIONS}
      />
      <FilterActions>
        <ActionButton variant="default" onClick={onApply}>
          查询
        </ActionButton>
        <ActionButton variant="secondary" onClick={onReset}>
          重置
        </ActionButton>
      </FilterActions>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
