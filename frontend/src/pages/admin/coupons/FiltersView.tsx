import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
  type AppliedFilter,
} from './components';
import { STATUS_OPTIONS, TYPE_OPTIONS } from './constants';
import {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from './utils';

const ALL_STATUS_VALUE = '__all__';
const ALL_TYPE_VALUE = '__all_types__';
interface FiltersViewProps {
  code: string;
  name: string;
  from: string;
  to: string;
  onCodeChange: (next: string) => void;
  onNameChange: (next: string) => void;
  onDateChange: (range: { from: string; to: string }) => void;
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
 * 券筛选条：状态 / 类型 / 日期 / 券码 / 名称。
 *
 * 类型 / 状态下拉是离散枚举，改动即时生效；关键词是草稿，回车或点「查询」才提交。
 * 地址栏参数不可信：只接受本页下拉里真实存在的取值，否则会把非法枚举直接送到
 * 后端变成一次 400 —— 这个约束由 `useList` 在初始化时保证。
 */
export function FiltersView({
  code,
  name,
  from,
  to,
  onCodeChange,
  onNameChange,
  onDateChange,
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
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按状态筛选"
          value={status ?? ALL_STATUS_VALUE}
          onChange={(value) =>
            onStatusChange(value === ALL_STATUS_VALUE ? undefined : value)
          }
          options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, ...STATUS_OPTIONS]}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按类型筛选"
          value={type ?? ALL_TYPE_VALUE}
          onChange={(value) =>
            onTypeChange(value === ALL_TYPE_VALUE ? undefined : value)
          }
          options={[{ value: ALL_TYPE_VALUE, label: '全部类型' }, ...TYPE_OPTIONS]}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="日期快捷筛选"
          value={activeDatePreset(from, to)}
          onChange={(value) => {
            if (value === ALL_DATE_VALUE) {
              onDateChange({ from: '', to: '' });
              return;
            }
            const range = dateRangeForPreset(value);
            if (range) onDateChange(range);
          }}
          options={DATE_PRESET_OPTIONS}
        />
        <DateRangeField
          className="w-60"
          ariaLabel="按有效期筛选"
          from={from}
          to={to}
          onChange={onDateChange}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-56"
          ariaLabel="按券码搜索"
          placeholder="券码"
          value={code}
          onChange={onCodeChange}
          onEnter={onApply}
        />
        <ClearableField
          className="w-56"
          ariaLabel="按名称搜索"
          placeholder="名称"
          value={name}
          onChange={onNameChange}
          onEnter={onApply}
        />
        {/* 动作按钮右对齐，与全站其余筛选栏一致；右侧留白是刻意的呼吸区 */}
        <FilterActions>
          <ActionButton variant="default" size="sm" onClick={onApply}>
            查询
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={onReset} disabled={!hasFilter}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
