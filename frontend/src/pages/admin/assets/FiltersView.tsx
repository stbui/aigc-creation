import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  DateRangeField,
  FilterActions,
  FilterBar,
  SelectField,
  type SelectFieldOption,
  type AppliedFilter,
} from './components';
import { BACKEND_OPTIONS, KIND_OPTIONS, STATUS_OPTIONS } from './constants';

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
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SelectField
          className="w-32"
          ariaLabel="按类型筛选"
          allowClear
          clearLabel="全部类型"
          value={kind}
          onChange={onKindChange}
          options={KIND_OPTIONS}
        />
        <SelectField
          className="w-32"
          ariaLabel="按状态筛选"
          allowClear
          clearLabel="全部状态"
          value={status}
          onChange={onStatusChange}
          options={STATUS_OPTIONS}
        />
        <SelectField
          className="w-36"
          ariaLabel="按存储后端筛选"
          allowClear
          clearLabel="全部存储后端"
          value={backend}
          onChange={onBackendChange}
          options={BACKEND_OPTIONS}
        />
        <SelectField
          className="w-40"
          ariaLabel="按能力筛选"
          allowClear
          clearLabel="全部能力"
          value={capability}
          onChange={onCapabilityChange}
          options={capabilityOptions}
        />
      </div>
      <div className="flex basis-full items-center gap-2">
        <DateRangeField
          className="w-56"
          ariaLabel="按上传时间筛选"
          from={from}
          to={to}
          onChange={onRangeChange}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-56"
          placeholder="ID / 能力关键词"
          ariaLabel="按素材 ID 或能力关键词筛选"
          value={keyword}
          onChange={onKeywordChange}
          onEnter={onApply}
        />
        {/* 邮箱是可直接粘贴的等值条件；日期沿用全站 YYYY-MM-DD 口径。 */}
        <ClearableField
          className="w-44"
          ariaLabel="按用户邮箱筛选"
          placeholder="用户邮箱"
          value={email}
          onChange={onEmailChange}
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
