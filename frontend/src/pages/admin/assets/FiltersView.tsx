import { format, subDays } from 'date-fns';
import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
  type SelectFieldOption,
  type AppliedFilter,
} from './components';
import { BACKEND_OPTIONS, KIND_OPTIONS, STATUS_OPTIONS } from './constants';

const ALL_DATE_VALUE = '__all_dates__';
const ALL_STATUS_VALUE = '__all_status__';
const ALL_KIND_VALUE = '__all_kinds__';
const ALL_BACKEND_VALUE = '__all_backends__';
const ALL_CAPABILITY_VALUE = '__all_capabilities__';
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
  kind: string | undefined;
  status: string | undefined;
  backend: string | undefined;
  capability: string | undefined;
  email: string;
  from: string;
  to: string;
  capabilityOptions: SelectFieldOption[];
  appliedChips: AppliedFilter[];
  onKeywordChange: (value: string) => void;
  onKindChange: (value: string | undefined) => void;
  onStatusChange: (value: string | undefined) => void;
  onBackendChange: (value: string | undefined) => void;
  onCapabilityChange: (value: string | undefined) => void;
  onEmailChange: (value: string) => void;
  onRangeChange: (range: { from: string; to: string }) => void;
  onApply: () => void;
  onReset: () => void;
}

/** 素材筛选条（scheme 视图 `FiltersView`）：保留草稿值，点击查询后才写入列表查询参数。 */
export function FiltersView({
  keyword,
  kind,
  status,
  backend,
  capability,
  email,
  from,
  to,
  capabilityOptions,
  appliedChips,
  onKeywordChange,
  onKindChange,
  onStatusChange,
  onBackendChange,
  onCapabilityChange,
  onEmailChange,
  onRangeChange,
  onApply,
  onReset,
}: FiltersViewProps) {
  const hasDraftFilter =
    appliedChips.length > 0 ||
    Boolean(keyword || kind || status || backend || capability || email || from || to);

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
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按类型筛选"
          value={kind ?? ALL_KIND_VALUE}
          onChange={(value) => onKindChange(value === ALL_KIND_VALUE ? undefined : value)}
          options={[{ value: ALL_KIND_VALUE, label: '全部类型' }, ...KIND_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按存储类型筛选"
          value={backend ?? ALL_BACKEND_VALUE}
          onChange={(value) => onBackendChange(value === ALL_BACKEND_VALUE ? undefined : value)}
          options={[{ value: ALL_BACKEND_VALUE, label: '全部存储类型' }, ...BACKEND_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按生成类型筛选"
          value={capability ?? ALL_CAPABILITY_VALUE}
          onChange={(value) =>
            onCapabilityChange(value === ALL_CAPABILITY_VALUE ? undefined : value)
          }
          options={[
            { value: ALL_CAPABILITY_VALUE, label: '全部生成类型' },
            ...capabilityOptions,
          ]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="日期快捷筛选"
          value={activeDatePreset(from, to)}
          onChange={(value) => {
            if (value === ALL_DATE_VALUE) {
              onRangeChange({ from: '', to: '' });
              return;
            }
            const range = dateRangeForPreset(value);
            if (range) onRangeChange(range);
          }}
          options={DATE_PRESET_OPTIONS}
        />
        <DateRangeField
          className="w-60"
          ariaLabel="按上传日期筛选"
          from={from}
          to={to}
          onChange={onRangeChange}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-44"
          ariaLabel="按用户邮箱筛选"
          placeholder="用户邮箱"
          value={email}
          onChange={onEmailChange}
          onEnter={onApply}
        />
        <ClearableField
          className="w-56"
          placeholder="ID / 生成类型关键词"
          ariaLabel="按素材 ID 或生成类型关键词筛选"
          value={keyword}
          onChange={onKeywordChange}
          onEnter={onApply}
        />
        <FilterActions>
          <ActionButton variant="default" size="sm" onClick={onApply}>
            查询
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={onReset} disabled={!hasDraftFilter}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
