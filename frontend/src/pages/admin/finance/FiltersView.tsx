import { ActionButton, FilterActions, FilterBar, TextField } from './components';

/**
 * 财务分析的区间筛选条（scheme 视图 `FiltersView`）。
 *
 * 日期输入只在点「查询」时提交；「近 30 天」直接套用默认区间。草稿由 `useList`
 * 持有，这里只受控输入并转发 `onApply` / `onReset`。
 */
export function FiltersView({
  from,
  to,
  onFromChange,
  onToChange,
  onApply,
  onReset,
  applying,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
  /** 已生效区间正在取数时禁用「查询」，避免重复提交 */
  applying: boolean;
}) {
  return (
    <FilterBar>
      <TextField ariaLabel="开始日期" type="date" value={from} onChange={onFromChange} />
      <TextField ariaLabel="结束日期" type="date" value={to} onChange={onToChange} />
      <FilterActions>
        <ActionButton onClick={onApply} disabled={applying}>
          查询
        </ActionButton>
        <ActionButton variant="secondary" size="sm" onClick={onReset}>
          近 30 天
        </ActionButton>
      </FilterActions>
    </FilterBar>
  );
}