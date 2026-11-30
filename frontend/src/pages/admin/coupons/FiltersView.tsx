import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  SelectField,
  type AppliedFilter,
} from './components';
import { STATUS_OPTIONS, TYPE_OPTIONS } from './constants';

interface FiltersViewProps {
  keyword: string;
  onKeywordChange: (next: string) => void;
  type: string | undefined;
  onTypeChange: (next: string | undefined) => void;
  status: string | undefined;
  onStatusChange: (next: string | undefined) => void;
  onApply: () => void;
  onReset: () => void;
  hasFilter: boolean;
  appliedChips: AppliedFilter[];
}

/**
 * 券筛选条：关键词 / 类型 / 状态。
 *
 * 类型 / 状态下拉是离散枚举，改动即时生效；关键词是草稿，回车或点「查询」才提交。
 * 地址栏参数不可信：只接受本页下拉里真实存在的取值，否则会把非法枚举直接送到
 * 后端变成一次 400 —— 这个约束由 `useList` 在初始化时保证。
 */
export function FiltersView({
  keyword,
  onKeywordChange,
  type,
  onTypeChange,
  status,
  onStatusChange,
  onApply,
  onReset,
  hasFilter,
  appliedChips,
}: FiltersViewProps) {
  return (
    <FilterBar>
      <ClearableField
        className="w-56"
        ariaLabel="按券码或名称搜索"
        placeholder="券码 / 名称"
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
        onChange={(value) => onTypeChange(value)}
        options={TYPE_OPTIONS}
      />
      <SelectField
        className="w-32"
        ariaLabel="按状态筛选"
        clearLabel="全部状态"
        allowClear
        value={status}
        onChange={(value) => onStatusChange(value)}
        options={STATUS_OPTIONS}
      />
      {/* 动作按钮右对齐，与全站其余筛选栏一致；右侧留白是刻意的呼吸区 */}
      <FilterActions>
        <ActionButton variant="default" onClick={onApply}>
          查询
        </ActionButton>
        <ActionButton variant="secondary" onClick={onReset} disabled={!hasFilter}>
          重置
        </ActionButton>
      </FilterActions>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
