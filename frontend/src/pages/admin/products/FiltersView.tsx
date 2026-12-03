import { Search } from 'lucide-react';
import {
  ActionButton,
  AppliedFilters,
  ClearableField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
  type AppliedFilter,
} from './components';
import { GRANT_TYPE_FILTER_OPTIONS, STATUS_OPTIONS } from './constants';

interface FiltersViewProps {
  q: string;
  onQChange: (next: string) => void;
  status: 'active' | 'offline' | undefined;
  onStatusChange: (next: 'active' | 'offline' | undefined) => void;
  grantType: 'immediate' | 'manual' | undefined;
  onGrantTypeChange: (next: 'immediate' | 'manual' | undefined) => void;
  onReset: () => void;
  hasFilter: boolean;
  appliedChips: AppliedFilter[];
}

/**
 * 商品筛选条：关键词 / 状态 / 发放方式。
 *
 * 商品总量是几十条量级，筛选在客户端即时完成 —— 改一个条件不必等一次请求，
 * 「正好搜到那一件」比「点了查询才生效」更顺手。已生效条件回显成 chip，
 * 与调用记录页保持同一套「筛选条 + chip」心智。
 */
export function FiltersView({
  q,
  onQChange,
  status,
  onStatusChange,
  grantType,
  onGrantTypeChange,
  onReset,
  hasFilter,
  appliedChips,
}: FiltersViewProps) {
  return (
    <FilterBar>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按状态筛选"
          value={status ?? '__all_status__'}
          onChange={(value) => onStatusChange(value === '__all_status__' ? undefined : (value as 'active' | 'offline'))}
          options={[{ value: '__all_status__', label: '全部状态' }, ...STATUS_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <SegmentedGroup
          ariaLabel="按发放方式筛选"
          value={grantType ?? '__all_grant_types__'}
          onChange={(value) => onGrantTypeChange(value === '__all_grant_types__' ? undefined : (value as 'immediate' | 'manual'))}
          options={[{ value: '__all_grant_types__', label: '全部发放方式' }, ...GRANT_TYPE_FILTER_OPTIONS]}
        />
      </div>
      <div className="flex basis-full flex-wrap items-center gap-2">
        <ClearableField
          className="w-64"
          ariaLabel="搜索商品"
          placeholder="商品名称 / SKU"
          icon={<Search className="size-3.5" aria-hidden />}
          value={q}
          onChange={onQChange}
        />
        <FilterActions>
          <ActionButton variant="secondary" size="sm" onClick={onReset} disabled={!hasFilter}>
            重置
          </ActionButton>
        </FilterActions>
      </div>
      <AppliedFilters items={appliedChips} onClearAll={onReset} />
    </FilterBar>
  );
}
