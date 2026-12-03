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
import { MEMBERSHIP_OPTIONS, ROLE_OPTIONS, SEGMENT_OPTIONS, STATUS_OPTIONS } from './constants';
import type {
  AdminUserMembershipFilter,
  AdminUserRole,
  AdminUserSegment,
  AdminUserStatus,
} from './types';

const ALL_ROLE_VALUE = '__all_roles__';
const ALL_STATUS_VALUE = '__all_status__';
const ALL_SEGMENT_VALUE = '__all_segments__';
const ALL_MEMBERSHIP_VALUE = '__all_memberships__';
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
  onKeywordChange: (value: string) => void;
  role?: AdminUserRole;
  onRoleChange: (value: AdminUserRole | undefined) => void;
  status?: AdminUserStatus;
  onStatusChange: (value: AdminUserStatus | undefined) => void;
  from: string;
  to: string;
  onDateRangeChange: (range: { from: string; to: string }) => void;
  segment?: AdminUserSegment;
  onSegmentChange: (value: AdminUserSegment | undefined) => void;
  membership?: AdminUserMembershipFilter;
  onMembershipChange: (value: AdminUserMembershipFilter | undefined) => void;
  appliedChips: AppliedFilter[];
  onApply: () => void;
  onReset: () => void;
}

/** 用户列表的筛选与排序工具栏。只负责展示和转发用户操作。 */
export function FiltersView({
  keyword,
  onKeywordChange,
  role,
  onRoleChange,
  status,
  onStatusChange,
  from,
  to,
  onDateRangeChange,
  segment,
  onSegmentChange,
  membership,
  onMembershipChange,
  appliedChips,
  onApply,
  onReset,
}: FiltersViewProps) {
  return (
    <>
      <FilterBar>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <SegmentedGroup
            ariaLabel="按角色筛选"
            value={role ?? ALL_ROLE_VALUE}
            onChange={(value) => onRoleChange(value === ALL_ROLE_VALUE ? undefined : (value as AdminUserRole))}
            options={[{ value: ALL_ROLE_VALUE, label: '全部角色' }, ...ROLE_OPTIONS]}
          />
        </div>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <SegmentedGroup
            ariaLabel="按状态筛选"
            value={status ?? ALL_STATUS_VALUE}
            onChange={(value) => onStatusChange(value === ALL_STATUS_VALUE ? undefined : (value as AdminUserStatus))}
            options={[{ value: ALL_STATUS_VALUE, label: '全部状态' }, ...STATUS_OPTIONS]}
          />
        </div>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <SegmentedGroup
            ariaLabel="按运营分群筛选"
            value={segment ?? ALL_SEGMENT_VALUE}
            onChange={(value) => onSegmentChange(value === ALL_SEGMENT_VALUE ? undefined : (value as AdminUserSegment))}
            options={[{ value: ALL_SEGMENT_VALUE, label: '全部分群' }, ...SEGMENT_OPTIONS]}
          />
        </div>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <SegmentedGroup
            ariaLabel="按会员状态筛选"
            value={membership ?? ALL_MEMBERSHIP_VALUE}
            onChange={(value) => onMembershipChange(value === ALL_MEMBERSHIP_VALUE ? undefined : (value as AdminUserMembershipFilter))}
            options={[{ value: ALL_MEMBERSHIP_VALUE, label: '全部会员' }, ...MEMBERSHIP_OPTIONS]}
          />
        </div>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <SegmentedGroup
            ariaLabel="日期快捷筛选"
            value={activeDatePreset(from, to)}
            onChange={(value) => {
              if (value === ALL_DATE_VALUE) {
                onDateRangeChange({ from: '', to: '' });
                return;
              }
              const range = dateRangeForPreset(value);
              if (range) onDateRangeChange(range);
            }}
            options={DATE_PRESET_OPTIONS}
          />
          <DateRangeField
            className="w-60"
            ariaLabel="按注册时间筛选"
            from={from}
            to={to}
            onChange={onDateRangeChange}
          />
        </div>
        <div className="flex basis-full flex-wrap items-center gap-2">
          <ClearableField
            className="w-full sm:w-56"
            ariaLabel="按关键词搜索用户"
            placeholder="邮箱 / 昵称 / 手机号 / 用户 ID"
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
        <AppliedFilters items={appliedChips} onClearAll={onReset} />
      </FilterBar>
    </>
  );
}
