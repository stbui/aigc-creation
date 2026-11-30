import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  DateRangeField,
  SelectField,
  type AppliedFilter,
  type SelectFieldOption,
} from './components';
import { STATUS_OPTIONS } from './constants';

interface TaskFiltersProps {
  status?: string;
  onStatusChange: (value: string | undefined) => void;
  capability?: string;
  onCapabilityChange: (value: string | undefined) => void;
  owner: string;
  onOwnerChange: (value: string) => void;
  project: string;
  onProjectChange: (value: string) => void;
  errorCode: string;
  onErrorCodeChange: (value: string) => void;
  from: string;
  to: string;
  onRangeChange: (range: { from: string; to: string }) => void;
  capabilityOptions: SelectFieldOption[];
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}

/** 任务列表的筛选条；只维护受控输入并转发查询动作。 */
export function FiltersView({
  status,
  onStatusChange,
  capability,
  onCapabilityChange,
  owner,
  onOwnerChange,
  project,
  onProjectChange,
  errorCode,
  onErrorCodeChange,
  from,
  to,
  onRangeChange,
  capabilityOptions,
  appliedChips,
  onApply,
  onReset,
}: TaskFiltersProps) {
  return (
    <FilterBar>
      <SelectField
        className="w-28"
        ariaLabel="按状态筛选"
        allowClear
        clearLabel="全部状态"
        value={status}
        onChange={onStatusChange}
        options={STATUS_OPTIONS}
      />
      <SelectField
        className="w-28"
        ariaLabel="按能力筛选"
        clearLabel="全部能力"
        allowClear
        value={capability}
        onChange={onCapabilityChange}
        options={capabilityOptions}
      />
      {/*
       * 用户按邮箱、项目按 id 直填而非下拉：
       * 后台用户可能有成千上万，下拉搜索反而不如粘贴快；邮箱与表格
       * 「用户」列展示口径一致，运营从工单里复制的也是邮箱。
       */}
      <ClearableField
        className="w-40"
        ariaLabel="按用户邮箱筛选"
        placeholder="用户邮箱"
        value={owner}
        onChange={onOwnerChange}
        onEnter={onApply}
      />
      <ClearableField
        className="w-32"
        ariaLabel="按项目 ID 筛选"
        placeholder="项目 ID"
        value={project}
        onChange={onProjectChange}
        onEnter={onApply}
      />
      <ClearableField
        className="w-32"
        ariaLabel="按错误码筛选"
        placeholder="错误码"
        value={errorCode}
        onChange={onErrorCodeChange}
        onEnter={onApply}
      />
      <DateRangeField
        className="w-56"
        ariaLabel="按创建时间筛选"
        from={from}
        to={to}
        onChange={onRangeChange}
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
