import { format, subDays } from 'date-fns';
import {
  ActionButton,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
} from './components';
import { BILLING_MODE_OPTIONS, REVIEW_OPTION, STATUS_OPTIONS } from './constants';

const ALL_STATUS_VALUE = '__all_status__';
const ALL_BILLING_MODE_VALUE = '__all_billing_modes__';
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

interface FiltersViewProps {
  status?: string;
  onStatusChange: (value: string | undefined) => void;
  billingMode?: string;
  onBillingModeChange: (value: string | undefined) => void;
  model: string;
  onModelChange: (value: string) => void;
  userEmail: string;
  onUserEmailChange: (value: string) => void;
  taskId: string;
  onTaskIdChange: (value: string) => void;
  from: string;
  to: string;
  onRangeChange: (range: { from: string; to: string }) => void;
  onApply: () => void;
  onReset: () => void;
}

/**
 * 账单筛选条：只维护受控输入并转发查询动作。
 *
 * 状态跨「待核对」队列口径（`REVIEW_OPTION`），它不是账单状态，由后端算；
 * 用户邮箱 / 任务 ID 直填而非下拉 —— 与表格列展示口径一致，运营从工单里复制的
 * 也是原文。日期用 `DateRangeField` 一次给足区间，避免两个裸 input 填反。
 */
export function FiltersView({
  status,
  onStatusChange,
  billingMode,
  onBillingModeChange,
  model,
  onModelChange,
  userEmail,
  onUserEmailChange,
  taskId,
  onTaskIdChange,
  from,
  to,
  onRangeChange,
  onApply,
  onReset,
}: FiltersViewProps) {
  return (
    <FilterBar>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="账单状态" value={status ?? ALL_STATUS_VALUE} onChange={(value) => onStatusChange(value === ALL_STATUS_VALUE ? undefined : value)} options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, REVIEW_OPTION, ...STATUS_OPTIONS]} />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="计费方式" value={billingMode ?? ALL_BILLING_MODE_VALUE} onChange={(value) => onBillingModeChange(value === ALL_BILLING_MODE_VALUE ? undefined : value)} options={[{ value: ALL_BILLING_MODE_VALUE, label: '全部计费方式' }, ...BILLING_MODE_OPTIONS]} />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-40"
          ariaLabel="模型编码"
          placeholder="前台模型编码"
          value={model}
          onChange={onModelChange}
          onEnter={onApply}
        />
        <ClearableField
          className="w-48"
          ariaLabel="用户邮箱"
          placeholder="用户邮箱"
          value={userEmail}
          onChange={onUserEmailChange}
          onEnter={onApply}
        />
        <ClearableField
          className="w-40"
          ariaLabel="任务 ID"
          placeholder="任务 ID"
          value={taskId}
          onChange={onTaskIdChange}
          onEnter={onApply}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup ariaLabel="日期快捷筛选" value={activeDatePreset(from, to)} onChange={(value) => onRangeChange(value === ALL_DATE_VALUE ? { from: '', to: '' } : (dateRangeForPreset(value) ?? { from, to }))} options={DATE_PRESET_OPTIONS} />
        <DateRangeField className="w-60" ariaLabel="按创建时间筛选" from={from} to={to} onChange={onRangeChange} />
      </div>
      <FilterActions>
        <ActionButton variant="default" size="sm" onClick={onApply}>
          查询
        </ActionButton>
        <ActionButton variant="secondary" size="sm" onClick={onReset}>
          重置
        </ActionButton>
      </FilterActions>
    </FilterBar>
  );
}
