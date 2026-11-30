import { ActionButton, FilterActions, FilterBar, SelectField } from './components';
import { BACKUP_FILTER_OPTIONS } from './constants';

/**
 * 备份列表的筛选条（scheme 视图 `FiltersView`）。
 *
 * 备份记录量级很小，筛选在客户端即时生效（不点查询）；筛选态由 `useList` 持有
 * 并与地址栏同源，这里只受控输入并转发 `onChange` / `onClear`。
 */
export function FiltersView({
  filter,
  onFilterChange,
  onClear,
}: {
  filter: string | undefined;
  onFilterChange: (value: string | undefined) => void;
  onClear: () => void;
}) {
  return (
    <FilterBar>
      <SelectField
        ariaLabel="备份筛选"
        value={filter}
        onChange={(value) => onFilterChange(value)}
        allowClear
        clearLabel="全部记录"
        options={BACKUP_FILTER_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
      />
      <FilterActions>
        {filter && (
          <ActionButton variant="secondary" size="sm" onClick={onClear}>
            清除筛选
          </ActionButton>
        )}
      </FilterActions>
    </FilterBar>
  );
}