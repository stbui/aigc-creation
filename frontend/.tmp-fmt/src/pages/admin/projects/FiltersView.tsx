import { ActionButton, ClearableField, DateRangeField, FilterActions, FilterBar } from './components';

export function FiltersView({
  keyword,
  email,
  from,
  to,
  hasAppliedFilters,
  onKeywordChange,
  onEmailChange,
  onDateChange,
  onApply,
  onReset,
}: {
  keyword: string;
  email: string;
  from: string;
  to: string;
  hasAppliedFilters: boolean;
  onKeywordChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onDateChange: (range: { from: string; to: string }) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <FilterBar>
      <ClearableField
        className="w-64"
        placeholder="项目名称"
        ariaLabel="按项目名称筛选"
        value={keyword}
        onChange={onKeywordChange}
        onEnter={onApply}
      />
      <ClearableField
        className="w-64"
        placeholder="用户邮箱"
        ariaLabel="按用户邮箱筛选"
        value={email}
        onChange={onEmailChange}
        onEnter={onApply}
      />
      <DateRangeField from={from} to={to} onChange={onDateChange} ariaLabel="按日期筛选" />
      <FilterActions>
        <ActionButton variant="default" onClick={onApply}>查询</ActionButton>
        <ActionButton variant="secondary" onClick={onReset} disabled={!keyword && !email && !from && !to && !hasAppliedFilters}>
          重置
        </ActionButton>
      </FilterActions>
    </FilterBar>
  );
}
