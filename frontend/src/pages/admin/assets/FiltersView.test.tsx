import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FiltersView } from './FiltersView';

vi.mock('./components', () => ({
  ActionButton: ({ children, ...props }: { children: React.ReactNode } & React.ComponentProps<'button'>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  AppliedFilters: ({ items, onClearAll }: { items: { label: string }[]; onClearAll: () => void }) =>
    items.length ? (
      <div data-testid="admin-filter-chips">
        {items.map((item) => item.label).join(', ')}
        <button type="button" onClick={onClearAll}>
          清除全部
        </button>
      </div>
    ) : null,
  ClearableField: ({
    ariaLabel,
    placeholder,
    value,
    onChange,
    onEnter,
  }: {
    ariaLabel: string;
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
    onEnter: () => void;
  }) => (
    <input
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => event.key === 'Enter' && onEnter()}
    />
  ),
  DateRangeField: ({
    ariaLabel,
    from,
    to,
    onChange,
  }: {
    ariaLabel: string;
    from: string;
    to: string;
    onChange: (range: { from: string; to: string }) => void;
  }) => (
    <div aria-label={ariaLabel}>
      <input aria-label={`${ariaLabel}开始`} value={from} onChange={(event) => onChange({ from: event.target.value, to })} />
      <input aria-label={`${ariaLabel}结束`} value={to} onChange={(event) => onChange({ from, to: event.target.value })} />
    </div>
  ),
  FilterActions: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  FilterBar: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <section data-testid="admin-filter" className={className}>
      {children}
    </section>
  ),
  SelectField: ({
    ariaLabel,
    value,
    onChange,
    options,
  }: {
    ariaLabel: string;
    value?: string;
    onChange: (value: string | undefined) => void;
    options: { value: string; label: string }[];
  }) => (
    <select aria-label={ariaLabel} value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
      <option value="">全部</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

const props = () => ({
  keyword: '',
  kind: undefined,
  status: undefined,
  backend: undefined,
  capability: undefined,
  email: '',
  from: '',
  to: '',
  capabilityOptions: [{ value: 'free_create', label: '自由创作' }],
  appliedChips: [],
  onKeywordChange: vi.fn(),
  onKindChange: vi.fn(),
  onStatusChange: vi.fn(),
  onBackendChange: vi.fn(),
  onCapabilityChange: vi.fn(),
  onEmailChange: vi.fn(),
  onRangeChange: vi.fn(),
  onApply: vi.fn(),
  onReset: vi.fn(),
});

describe('素材管理筛选条', () => {
  it('将筛选控件和操作固定在筛选行，条件芯片独立展示', () => {
    const onApply = vi.fn();
    const view = render(<FiltersView {...props()} onApply={onApply} appliedChips={[{ key: 'kind', label: '原始上传' }]} />);

    expect(view.getByTestId('admin-filter')).toBeVisible();
    expect(screen.getByRole('combobox', { name: '按类型筛选' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: '按存储后端筛选' })).toBeVisible();
    expect(screen.getByTestId('admin-filter-chips')).toHaveTextContent('原始上传');

    fireEvent.click(screen.getByRole('button', { name: '查询' }));
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('已有草稿或已生效条件时可重置', () => {
    const onReset = vi.fn();
    render(<FiltersView {...props()} email="user@example.com" onReset={onReset} />);

    const reset = screen.getByRole('button', { name: '重置' });
    expect(reset).not.toBeDisabled();
    fireEvent.click(reset);
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
