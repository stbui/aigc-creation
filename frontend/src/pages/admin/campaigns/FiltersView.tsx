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
import { EFFECTIVE_OPTIONS, TYPE_OPTIONS } from './constants';
import type { AdminCampaign, CampaignType } from './types';

type Effective = AdminCampaign['effective'];

const ALL_EFFECTIVE_VALUE = '__all_effective__';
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
  keyword: string;
  from: string;
  to: string;
  onKeywordChange: (value: string) => void;
  onDateChange: (range: { from: string; to: string }) => void;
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
  from,
  to,
  onKeywordChange,
  onDateChange,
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
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按生效状态筛选"
          value={effective ?? ALL_EFFECTIVE_VALUE}
          onChange={(value) =>
            onEffectiveChange(
              value === ALL_EFFECTIVE_VALUE ? undefined : (value as Effective),
            )
          }
          options={[{ value: ALL_EFFECTIVE_VALUE, label: '全部状态' }, ...EFFECTIVE_OPTIONS]}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按类型筛选"
          value={type ?? ALL_TYPE_VALUE}
          onChange={(value) =>
            onTypeChange(value === ALL_TYPE_VALUE ? undefined : (value as CampaignType))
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
          ariaLabel="按活动时间筛选"
          from={from}
          to={to}
          onChange={onDateChange}
        />
      </div>
      <ClearableField
        className="w-56"
        ariaLabel="按活动名称搜索"
        placeholder="输入活动名称"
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
