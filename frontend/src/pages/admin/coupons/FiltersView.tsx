import { format, subDays } from 'date-fns';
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

const ALL_STATUS_VALUE = '__all__';
const ALL_TYPE_VALUE = '__all_types__';
const ALL_DATE_VALUE = '__all_dates__';

const DATE_PRESET_OPTIONS = [
  { value: ALL_DATE_VALUE, label: '全部日期' },
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: 'last7', label: '近 7 天' },
  { value: 'last30', label: '近 30 天' },
];

function dateValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

function dateRangeForPreset(value: string, now = new Date()): { from: string; to: string } | null {
  const today = dateValue(now);
  if (value === 'today') return { from: today, to: today };
  if (value === 'yesterday') {
    const yesterday = dateValue(subDays(now, 1));
    return { from: yesterday, to: yesterday };
  }
  if (value === 'last7') return { from: dateValue(subDays(now, 6)), to: today };
  if (value === 'last30') return { from: dateValue(subDays(now, 29)), to: today };
  return null;
}

function activeDatePreset(from: string, to: string): string {
  if (!from && !to) return ALL_DATE_VALUE;
  const active = DATE_PRESET_OPTIONS.find((option) => {
    const range = dateRangeForPreset(option.value);
    return range?.from === from && range.to === to;
  });
  return active?.value ?? '';
}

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
