/**
 * 万物上身页面的骨架类串。
 *
 * 页面沿用 `SplitPanel` 的 432px 左栏 + 弹性右栏，不另写整页 CSS。
 * 断点使用 `max-[901px]:`（= ≤900 闭区间），见
 * `docs/design/standards/responsive-layout.md` §1.2。
 */

export const VT_LEFT_PANE = [
  'flex h-full min-h-0 min-w-0 flex-col gap-[var(--space-10)]',
  'min-[901px]:pr-1 max-[901px]:block max-[901px]:h-auto max-[901px]:gap-2.5',
].join(' ');

export const VT_FORM_CARD = 'flex h-full min-h-0 flex-col max-[901px]:block max-[901px]:h-auto';

export const VT_FORM_SCROLL = [
  'grid min-h-0 flex-1 content-start gap-3 overflow-y-auto',
  'min-[901px]:gap-2.5 max-[901px]:mb-3 max-[901px]:flex-none max-[901px]:overflow-visible',
].join(' ');

export const VT_NOTICE = [
  'm-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)]',
  'px-[var(--space-10)] py-[var(--space-6)] text-xs leading-5 text-[color:var(--warn-text)]',
].join(' ');

export const VT_FIELD_GRID = 'grid grid-cols-2 gap-x-2.5 gap-y-3 max-[640px]:grid-cols-1';

export const VT_FIELD = 'grid min-w-0 gap-1.5';

export const VT_FIELD_LABEL = 'text-xs leading-[18px] font-medium text-[color:var(--text-body)]';

export const VT_FIELD_HINT = 'text-xs leading-[18px] text-[color:var(--text-desc)]';

export const VT_FIELD_ERROR = 'text-xs leading-[18px] text-[color:var(--danger-text)]';

export const VT_TRIGGER = 'h-9 w-full rounded-[var(--radius-control)] bg-[var(--card-bg)]';

const VT_MODE_BASE = [
  'flex cursor-pointer flex-col items-start gap-1 rounded-[var(--radius-control)] border p-3 text-left transition-colors',
].join(' ');

export const VT_MODE_OPTION = `${VT_MODE_BASE} border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--border-hover)]`;

export const VT_MODE_OPTION_ACTIVE = `${VT_MODE_BASE} border-[var(--brand)] bg-[var(--brand-bg)]`;

export const VT_MODE_TITLE = 'text-sm font-semibold text-[color:var(--text-strong)]';

export const VT_MODE_DESC = 'text-xs leading-[18px] text-[color:var(--text-desc)]';

export const VT_TOGGLE_ROW = [
  'flex min-h-9 items-center justify-between gap-3',
  'rounded-[var(--radius-control)] bg-[var(--surface-soft)] p-3',
].join(' ');

export const VT_TOGGLE_COPY = 'flex min-w-0 flex-col gap-0.5';

export const VT_RESULT_PANE = [
  'flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto',
  'max-[901px]:h-auto max-[901px]:min-h-[360px] max-[901px]:overflow-visible',
].join(' ');

export const VT_RESULT_HEADER = 'flex items-center justify-between gap-3';

export const VT_RESULT_TITLE = 'm-0 text-sm leading-[22px] font-bold text-[color:var(--text-strong)]';

export const VT_SUMMARY = 'grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-2 max-[480px]:grid-cols-1 max-[480px]:gap-y-1';

export const VT_SUMMARY_LABEL = 'text-xs leading-5 text-[color:var(--text-desc)]';

export const VT_SUMMARY_VALUE = 'text-xs leading-5 font-medium text-[color:var(--text-body)]';

