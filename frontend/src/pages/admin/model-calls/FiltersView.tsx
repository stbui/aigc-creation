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
import {
  OPERATION_OPTIONS,
  REQUEST_KIND_OPTIONS,
  SOURCE_OPTIONS,
  STATUS_OPTIONS,
} from './constants';
import type { ModelCallFilterValues } from './types';

const ALL_DATE_VALUE = '__all_dates__';
const DATE_PRESET_OPTIONS = [
  { value: ALL_DATE_VALUE, label: '全部日期' },
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: 'last7', label: '近 7 天' },
  { value: 'last30', label: '近 30 天' },
];
const dateValue = (date: Date) => format(date, 'yyyy-MM-dd');
const dateRangeForPreset = (value: string, now = new Date()) => {
  const today = dateValue(now);
  if (value === 'today') return { from: today, to: today };
  if (value === 'yesterday') { const day = dateValue(subDays(now, 1)); return { from: day, to: day }; }
  if (value === 'last7') return { from: dateValue(subDays(now, 6)), to: today };
  if (value === 'last30') return { from: dateValue(subDays(now, 29)), to: today };
  return null;
};
const activeDatePreset = (from: string, to: string) => {
  if (!from && !to) return ALL_DATE_VALUE;
  return DATE_PRESET_OPTIONS.find((option) => { const range = dateRangeForPreset(option.value); return range?.from === from && range.to === to; })?.value ?? '';
};

/**
 * 筛选条：条件平铺在一屏内，点「查询」或回车才提交。
 *
 * 下拉项同样不即时查询 —— 全部条件行为一致，才不会出现「改了下拉表格动了、
 * 改了输入框表格没动」这种两套语义。草稿本身由 `useList` 持有，
 * 这里只负责把改动回抛上去。
 */
export function FiltersView({
  draft,
  onChange,
  appliedChips,
  onApply,
  onReset,
}: {
  draft: ModelCallFilterValues;
  onChange: (patch: Partial<ModelCallFilterValues>) => void;
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <FilterBar>
      {[
        ['调用状态', draft.status, STATUS_OPTIONS, 'status'],
        ['请求类型', draft.requestKind, REQUEST_KIND_OPTIONS, 'requestKind'],
        ['调用来源', draft.source, SOURCE_OPTIONS, 'source'],
        ['调用操作', draft.operation, OPERATION_OPTIONS, 'operation'],
      ].map(([label, value, options, key]) => (
        <div className="flex basis-full flex-wrap items-center gap-2" key={key as string}>
          <SegmentedGroup
            ariaLabel={label as string}
            value={(value as string | undefined) ?? `__all_${key}__`}
            onChange={(next) => onChange({ [key as string]: next.startsWith('__all_') ? undefined : next })}
            options={[{ value: `__all_${key}__`, label: `全部${(label as string).replace('调用', '')}` }, ...(options as Array<{ value: string; label: string }>)]}
          />
        </div>
      ))}
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="日期快捷筛选" value={activeDatePreset(draft.from, draft.to)} onChange={(value) => onChange(value === ALL_DATE_VALUE ? { from: '', to: '' } : (dateRangeForPreset(value) ?? {}))} options={DATE_PRESET_OPTIONS} />
        <DateRangeField from={draft.from} to={draft.to} onChange={({ from, to }) => onChange({ from, to })} className="w-60" />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          ariaLabel="任务 ID"
          value={draft.taskId}
          onChange={(value) => onChange({ taskId: value })}
          placeholder="任务 ID"
          onEnter={onApply}
          className="w-40"
        />
        <ClearableField
          ariaLabel="用户邮箱"
          value={draft.userEmail}
          onChange={(value) => onChange({ userEmail: value })}
          placeholder="用户邮箱"
          onEnter={onApply}
          className="w-40"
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
