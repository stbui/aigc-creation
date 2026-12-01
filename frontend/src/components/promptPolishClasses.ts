/**
 * PromptPolishModal / ImageToPromptModal 共享样式 —— 原 `./PromptPolishModal.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - `.pt-polish-textonly.is-on` 条件类名在组件层表达
 *   - 设计令牌一律消费 `var(--*)`
 */

export const PT_MODAL_HEAD = 'flex flex-col gap-[var(--space-2)] pr-8';

export const PT_MODAL_EYEBROW = 'text-xs leading-4 text-[color:var(--text-desc)]';

export const PT_MODAL_TITLE = 'm-0 text-lg font-bold leading-6 text-[color:var(--text-strong)]';

export const PT_BTN =
  'inline-flex items-center justify-center gap-[var(--space-6)] h-8 px-3.5 rounded-[var(--radius-control)] text-[13px] font-inherit cursor-pointer transition-all duration-[0.15s]';

export const PT_BTN_DISABLED = 'opacity-45 cursor-not-allowed';

export const PT_BTN_GHOST =
  'bg-[var(--card-bg)] border border-[var(--border)] text-[color:var(--text-body)] hover:not-disabled:border-[var(--brand-light)] hover:not-disabled:text-[color:var(--brand)]';

export const PT_BTN_PRIMARY =
  'bg-[var(--brand)] border border-[var(--brand)] text-[color:var(--card-bg)] hover:not-disabled:bg-[var(--brand-hover)] hover:not-disabled:border-[var(--brand-hover)]';

export const PT_POLISH_SOURCE =
  'mt-[var(--space-4)] bg-[var(--surface)] rounded-[var(--radius-control)] p-[var(--space-12)]';

export const PT_POLISH_SOURCE_HEAD =
  'flex items-center justify-between gap-[var(--space-12)] mb-[var(--space-8)]';

export const PT_POLISH_SOURCE_LABEL =
  'text-[13px] font-bold leading-[18px] text-[color:var(--text-strong)]';

export const PT_POLISH_TEXTONLY =
  'text-xs leading-[18px] text-[color:var(--text-body)] bg-transparent border-0 p-0 cursor-pointer hover:text-[color:var(--brand)]';

export const PT_POLISH_TEXTONLY_ON = 'text-[color:var(--brand)] font-semibold';

export const PT_POLISH_SOURCE_BODY =
  'text-[13px] leading-5 text-[color:var(--text-body)] whitespace-pre-wrap break-words max-h-24 overflow-auto';

export const PT_POLISH_OUTPUT = 'relative mt-[var(--space-12)]';

export const PT_POLISH_TEXTAREA =
  'w-full min-h-[180px] border border-[var(--border)] rounded-[var(--radius-control)] p-[var(--space-10)_var(--space-12)] text-[13px] font-inherit leading-[21px] text-[color:var(--text-strong)] bg-[var(--card-bg)] resize-y outline-none focus:border-[var(--brand-light)] placeholder:text-[color:var(--placeholder-text)]';

export const PT_POLISH_LOADING = 'absolute top-2.5 right-3';

export const PT_POLISH_FOOT =
  'flex items-center justify-between gap-[var(--space-12)] mt-[var(--space-12)]';

export const PT_POLISH_COUNT = 'text-xs leading-[18px] text-[color:var(--text-desc)]';

export const PT_POLISH_ACTIONS = 'flex items-center gap-[var(--space-8)]';

export const PT_POLISH_SOURCE_NOTE =
  'm-[var(--space-10)_0_0] text-xs leading-4 text-[color:var(--text-desc)] text-right';
