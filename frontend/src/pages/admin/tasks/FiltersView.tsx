import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  DateRangeField,
  SegmentedGroup,
  type AppliedFilter,
  type SelectFieldOption,
} from './components';
import { STATUS_OPTIONS } from './constants';
import {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from './utils';

const ALL_STATUS_VALUE = '__all_status__';
const ALL_CAPABILITY_VALUE = '__all_capabilities__';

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
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="按状态筛选" value={status ?? ALL_STATUS_VALUE} onChange={(value) => onStatusChange(value === ALL_STATUS_VALUE ? undefined : value)} options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, ...STATUS_OPTIONS]} />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="按生成类型筛选" value={capability ?? ALL_CAPABILITY_VALUE} onChange={(value) => onCapabilityChange(value === ALL_CAPABILITY_VALUE ? undefined : value)} options={[{ value: ALL_CAPABILITY_VALUE, label: '全部生成类型' }, ...capabilityOptions]} />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="日期快捷筛选" value={activeDatePreset(from, to)} onChange={(value) => onRangeChange(value === ALL_DATE_VALUE ? { from: '', to: '' } : (dateRangeForPreset(value) ?? { from, to }))} options={DATE_PRESET_OPTIONS} />
        <DateRangeField className="w-60" ariaLabel="按创建时间筛选" from={from} to={to} onChange={onRangeChange} />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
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
        <FilterActions>
          <ActionButton variant="default" size="sm" onClick={onApply}>
            查询
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={onReset}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
