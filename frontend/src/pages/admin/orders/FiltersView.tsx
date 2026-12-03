import { format, subDays } from 'date-fns';
import {
  ActionButton,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
} from './components';
import { CHANNEL_OPTIONS, STATUS_OPTIONS } from './constants';

const ALL_STATUS_VALUE = '__all__';
const ALL_CHANNEL_VALUE = '__all_channels__';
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

export interface OrderFilterValues {
  status?: string;
  orderNo: string;
  email: string;
  channel?: string;
  from: string;
  to: string;
}

export type OrderFilterKey = keyof OrderFilterValues;

/** 订单列表筛选条：只负责草稿值与交互，应用/重置由页面统一写查询参数。 */
export function FiltersView({
  values,
  onChange,
  onApply,
  onReset,
}: {
  values: OrderFilterValues;
  onChange: (key: OrderFilterKey, value: string | undefined) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <FilterBar>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按状态筛选"
          value={values.status ?? ALL_STATUS_VALUE}
          onChange={(value) =>
            onChange('status', value === ALL_STATUS_VALUE ? undefined : value)
          }
          options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, ...STATUS_OPTIONS]}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="按渠道筛选"
          value={values.channel ?? ALL_CHANNEL_VALUE}
          onChange={(value) =>
            onChange('channel', value === ALL_CHANNEL_VALUE ? undefined : value)
          }
          options={[{ value: ALL_CHANNEL_VALUE, label: '全部渠道' }, ...CHANNEL_OPTIONS]}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <SegmentedGroup
          ariaLabel="日期快捷筛选"
          value={activeDatePreset(values.from, values.to)}
          onChange={(value) => {
            if (value === ALL_DATE_VALUE) {
              onChange('from', '');
              onChange('to', '');
              return;
            }
            const range = dateRangeForPreset(value);
            if (range) {
              onChange('from', range.from);
              onChange('to', range.to);
            }
          }}
          options={DATE_PRESET_OPTIONS}
        />
        <DateRangeField
          className="w-60"
          from={values.from}
          to={values.to}
          onChange={({ from, to }) => {
            onChange('from', from);
            onChange('to', to);
          }}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-72"
          ariaLabel="按订单号搜索"
          placeholder="订单号"
          value={values.orderNo}
          onChange={(value) => onChange('orderNo', value)}
          onEnter={onApply}
        />
        {/*
         * 邮箱而非用户 ID: 客服拿到的是用户自报的邮箱。用 ID 意味着先查用户
         * 再查订单, 多一步且该用户未必记得自己的 id。
         */}
        <ClearableField
          className="w-80"
          ariaLabel="按用户邮箱搜索"
          placeholder="用户邮箱"
          value={values.email}
          onChange={(value) => onChange('email', value)}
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
    </FilterBar>
  );
}
