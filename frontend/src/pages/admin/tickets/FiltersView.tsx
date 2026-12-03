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
import type { TicketFilterDraft } from './types';

const PRIORITY_OPTIONS = [
  { value: 'high', label: '高' },
  { value: 'normal', label: '中' },
  { value: 'low', label: '低' },
];

const ASSIGNEE_OPTIONS = [{ value: 'unassigned', label: '仅未指派' }];
const ALL_STATUS_VALUE = '__all_status__';
const ALL_TYPE_VALUE = '__all_types__';
const ALL_PRIORITY_VALUE = '__all_priorities__';
const ALL_ASSIGNEE_VALUE = '__all_assignees__';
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

/**
 * 工单列表的筛选条（scheme 视图 `FiltersView`）。
 *
 * 所有条件**同一时机提交**：原先下拉是选中即 `setQuery`、关键词要按「查询」，
 * 同一条筛选条里两种时机，而「查询」按钮实际不管那四个下拉 —— 运营按了查询，
 * 以为是它生效的。现在全部走草稿，`onApply` 一次提交。
 */
export function FiltersView({
  draft,
  onDraftChange,
  keyword,
  onKeywordChange,
  chips,
  onApply,
  onReset,
}: {
  draft: TicketFilterDraft;
  onDraftChange: (patch: Partial<TicketFilterDraft>) => void;
  keyword: string;
  onKeywordChange: (value: string) => void;
  chips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <FilterBar>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按状态筛选"
          value={draft.status ?? ALL_STATUS_VALUE}
          onChange={(value) => onDraftChange({ status: value === ALL_STATUS_VALUE ? undefined : value })}
          options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, ...STATUS_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按类型筛选"
          value={draft.type ?? ALL_TYPE_VALUE}
          onChange={(value) => onDraftChange({ type: value === ALL_TYPE_VALUE ? undefined : value })}
          options={[{ value: ALL_TYPE_VALUE, label: '全部类型' }, ...TYPE_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按优先级筛选"
          value={draft.priority ?? ALL_PRIORITY_VALUE}
          onChange={(value) => onDraftChange({ priority: value === ALL_PRIORITY_VALUE ? undefined : value })}
          options={[{ value: ALL_PRIORITY_VALUE, label: '全部优先级' }, ...PRIORITY_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按归属筛选"
          value={draft.assigneeId ?? ALL_ASSIGNEE_VALUE}
          onChange={(value) => onDraftChange({ assigneeId: value === ALL_ASSIGNEE_VALUE ? undefined : value })}
          options={[{ value: ALL_ASSIGNEE_VALUE, label: '全部归属' }, ...ASSIGNEE_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="日期快捷筛选"
          value={activeDatePreset(draft.from, draft.to)}
          onChange={(value) => {
            if (value === ALL_DATE_VALUE) {
              onDraftChange({ from: '', to: '' });
              return;
            }
            const range = dateRangeForPreset(value);
            if (range) onDraftChange(range);
          }}
          options={DATE_PRESET_OPTIONS}
        />
        <DateRangeField
          from={draft.from}
          to={draft.to}
          onChange={({ from, to }) => onDraftChange({ from, to })}
          className="w-60"
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-56"
          placeholder="用户邮箱"
          ariaLabel="用户邮箱"
          value={draft.userEmail}
          onChange={(value) => onDraftChange({ userEmail: value })}
          onEnter={onApply}
        />
        <ClearableField
          className="w-56"
          placeholder="工单号 / 标题 / 正文"
          ariaLabel="工单号 / 标题 / 正文"
          value={keyword}
          onChange={onKeywordChange}
          onEnter={onApply}
        />
        <FilterActions>
          <ActionButton variant="default" onClick={onApply}>
            查询
          </ActionButton>
          <ActionButton variant="secondary" onClick={onReset}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={chips} onClearAll={onReset} />
    </FilterBar>
  );
}
