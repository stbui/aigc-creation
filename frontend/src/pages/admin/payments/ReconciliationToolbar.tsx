import {
  ActionButton,
  AppliedFilters,
  DateField,
  FilterActions,
  FilterBar,
  SelectField,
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
  onExport: () => void;
  exporting: boolean;
  exportDisabled: boolean;
  appliedChips: AppliedFilter[];
}) {
  return (
    <FilterBar>
      <SelectField
        value={values.providerId}
        onChange={(value) => onChange('providerId', value)}
        options={providerOptions}
        allowClear
        clearLabel="全部收款来源"
        className="w-[140px]"
        ariaLabel="交易核对收款来源"
      />
      <SelectField
        value={values.providerInstanceId}
        onChange={(value) => onChange('providerInstanceId', value)}
        options={instanceOptions}
        allowClear
        clearLabel="选择通道"
        placeholder={values.providerId ? '选择通道' : '先选收款来源'}
        className="w-[170px]"
        ariaLabel="交易核对收款通道"
        disabled={!values.providerId}
      />
      <SelectField
        value={values.status}
        onChange={(value) => onChange('status', value)}
        options={statusOptions}
        allowClear
        clearLabel="全部状态"
        className="w-[120px]"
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
