import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  SelectField,
  type AppliedFilter,
} from './components';
import { STATUS_OPTIONS } from './constants';
import type { InvoiceStatus } from './types';

/**
 * 发票列表的筛选条（scheme 视图 `FiltersView`）。
 *
 * 所有条件同一时机提交：下拉与关键词都在「查询」或回车时提交，避免「改了输入框
 * 表格没动」的两套语义。草稿本身由 `useList` 持有，这里只受控输入并转发
 * `onApply` / `onReset`。
 */
export function FiltersView({
  status,
  onStatusChange,
  keyword,
  onKeywordChange,
  appliedChips,
  onApply,
  onReset,
}: {
  status: InvoiceStatus | undefined;
  onStatusChange: (value: InvoiceStatus | undefined) => void;
  keyword: string;
  onKeywordChange: (value: string) => void;
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <FilterBar>
      <SelectField
        className="w-32"
        ariaLabel="按状态筛选"
        clearLabel="全部状态"
        allowClear
        value={status}
        onChange={(value) => onStatusChange(value as InvoiceStatus | undefined)}
        options={STATUS_OPTIONS}
      />
      <ClearableField
        className="w-64"
        ariaLabel="按发票号或抬头搜索"
        placeholder="发票号 / 订单号 / 抬头"
        value={keyword}
        onChange={onKeywordChange}
        onEnter={onApply}
      />
      <FilterActions>
        <ActionButton variant="default" size="sm" onClick={onApply}>
          查询
        </ActionButton>
        <ActionButton variant="secondary" size="sm" onClick={onReset}>
          重置
        </ActionButton>
      </FilterActions>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}