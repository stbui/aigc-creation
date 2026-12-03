import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  Segmented,
  type AppliedFilter,
} from './components';

interface FiltersViewProps {
  email: string;
  from: string;
  to: string;
  onEmailChange: (value: string) => void;
  onDateChange: (range: { from: string; to: string }) => void;
  onDatePreset: (preset: 'today' | 'yesterday' | '7d' | '30d') => void;
  status: string;
  onStatusChange: (value: string) => void;
  appliedChips: AppliedFilter[];
  hasFilter: boolean;
  onApply: () => void;
  onReset: () => void;
}

/**
 * 积分账本筛选条：账号状态（正常 / 已注销）+ 用户邮箱。
 *
 * 状态切换即时生效（无需点查询）：它改变的是「看哪一类账户」，与输入框的
 * 「精确匹配」性质不同。邮箱是精确查询，点「查询」才提交。
 * 「已注销」视图下勾选 = 物理清除，视图提示由 ListView 的 Panel 承担。
 */
export function FiltersView({
  email,
  from,
  to,
  onEmailChange,
  onDateChange,
  onDatePreset,
  status,
  onStatusChange,
  appliedChips,
  hasFilter,
  onApply,
  onReset,
}: FiltersViewProps) {
  return (
    <FilterBar className="flex-col items-stretch">
      <div className="flex items-center gap-2">
        <Segmented
          ariaLabel="账号状态"
          value={status}
          onChange={onStatusChange}
          options={[
            { value: 'normal', label: '正常' },
            { value: 'deleted', label: '已注销' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          ariaLabel="日期快捷筛选"
          value=""
          onChange={(value) => value && onDatePreset(value as 'today' | 'yesterday' | '7d' | '30d')}
          options={[
            { value: 'today', label: '今天' },
            { value: 'yesterday', label: '昨天' },
            { value: '7d', label: '近 7 天' },
            { value: '30d', label: '近 30 天' },
          ]}
        />
        <DateRangeField ariaLabel="按日期范围筛选" from={from} to={to} onChange={onDateChange} />
      </div>
      <div className="flex items-center gap-2">
        <ClearableField
          className="w-56"
          ariaLabel="按用户邮箱筛选"
          placeholder="输入邮箱查找账号"
          value={email}
          onChange={onEmailChange}
          onEnter={onApply}
        />
        <FilterActions>
          <ActionButton variant="default" onClick={onApply}>
            查找
          </ActionButton>
          <ActionButton variant="secondary" onClick={onReset}>
            清空
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
