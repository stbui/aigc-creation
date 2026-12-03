import {
  ActionButton,
  AppliedFilters,
  DateField,
  FilterActions,
  FilterBar,
  SegmentedGroup,
  type AppliedFilter,
} from './components';
import type { ReconciliationFilterKey, ReconciliationFilterValues } from './constants';

/**
 * 交易核对工具栏：收款来源 + 通道 + 账单日 + 状态是页面**唯一**一套条件。
 *
 * 收款来源与账单日同时喂给「开始核对」和列表筛选 —— 执行区与筛选条共用同一套条件，
 * 避免出现两套来源与日期控件。执行成功后由页面把当前条件写入
 * 已生效筛选，列表随即切到本次核对的来源与账单日。
 *
 * 日期是单日账单（对账的最小粒度），列表查询时按 `from = to` 展开成区间。
 */
export function ReconciliationToolbar({
  values,
  providerOptions,
  instanceOptions,
  statusOptions,
  minBillDate,
  maxBillDate,
  canReconcile,
  onChange,
  onApply,
  onReset,
  onRun,
  onOpenImport,
  appliedChips,
}: {
  values: ReconciliationFilterValues;
  providerOptions: Array<{ value: string; label: string }>;
  instanceOptions: Array<{ value: string; label: string }>;
  statusOptions: Array<{ value: string; label: string }>;
  minBillDate: string;
  maxBillDate: string;
  canReconcile: boolean;
  onChange: (key: ReconciliationFilterKey, value: string | undefined) => void;
  onApply: () => void;
  onReset: () => void;
  onRun: () => void;
  onOpenImport: () => void;
  appliedChips: AppliedFilter[];
}) {
  return (
    <FilterBar>
      <SegmentedGroup
        value={values.providerId ?? '__all_provider__'}
        onChange={(value) => onChange('providerId', value === '__all_provider__' ? undefined : value)}
        options={[{ value: '__all_provider__', label: '全部收款来源' }, ...providerOptions]}
        ariaLabel="交易核对收款来源"
      />
      <SegmentedGroup
        value={values.providerInstanceId ?? '__all_instance__'}
        onChange={(value) => onChange('providerInstanceId', value === '__all_instance__' ? undefined : value)}
        options={[{ value: '__all_instance__', label: values.providerId ? '全部通道' : '先选收款来源' }, ...instanceOptions]}
        ariaLabel="交易核对收款通道"
      />
      <SegmentedGroup
        value={values.status ?? '__all_reconcile_status__'}
        onChange={(value) => onChange('status', value === '__all_reconcile_status__' ? undefined : value)}
        options={[{ value: '__all_reconcile_status__', label: '全部状态' }, ...statusOptions]}
        ariaLabel="交易核对状态"
      />
      <DateField
        value={values.billDate}
        onChange={(value) => onChange('billDate', value)}
        ariaLabel="账单日期"
        minDate={minBillDate}
        maxDate={maxBillDate}
        className="w-[150px]"
      />
      <FilterActions>
        <ActionButton
          onClick={onRun}
          disabled={
            !canReconcile ||
            !values.providerId ||
            !values.providerInstanceId ||
            !values.billDate
          }
        >
          开始核对
        </ActionButton>
        <ActionButton
          variant="outline"
          onClick={onOpenImport}
          disabled={
            !canReconcile ||
            providerOptions.length === 0 ||
            !values.providerId ||
            !values.providerInstanceId
          }
        >
          导入 CSV
        </ActionButton>
        <ActionButton variant="secondary" onClick={onApply}>
          查询
        </ActionButton>
        <ActionButton variant="ghost" onClick={onReset}>
          重置
        </ActionButton>
      </FilterActions>
      <AppliedFilters items={appliedChips} />
    </FilterBar>
  );
}
