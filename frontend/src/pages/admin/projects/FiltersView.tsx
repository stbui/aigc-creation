import { ActionButton, ClearableField, FilterActions, FilterBar } from './components';

export function FiltersView({
  keyword,
  appliedKeyword,
  onKeywordChange,
  onApply,
  onReset,
}: {
  keyword: string;
  appliedKeyword: string;
  onKeywordChange: (value: string) => void;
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
      <FilterActions>
        <ActionButton variant="default" onClick={onApply}>查询</ActionButton>
        <ActionButton variant="secondary" onClick={onReset} disabled={!keyword && !appliedKeyword}>
          重置
        </ActionButton>
      </FilterActions>
    </FilterBar>
  );
}
