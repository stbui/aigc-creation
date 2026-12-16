/**
 * ExceptionPage 的类串 —— 原 `./ExceptionPage.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。全站只剩这一套异常页，
 * 色值全部引用语义 token。两种容器：`EXC_FULL` 撑满视口（路由级，
 * 外壳内由 AppLayout.css 收成内容区满高），`EXC` 嵌内容区（局部失败态）。
 */

export const EXC = 'flex min-h-[60vh] items-center justify-center px-6 py-12';

export const EXC_FULL =
  'min-h-screen bg-[radial-gradient(120%_80%_at_50%_0%,var(--brand-bg)_0%,var(--page-bg)_62%)] px-6 py-20';

export const EXC_INNER = 'flex w-full max-w-[520px] flex-col items-center text-center';

/** 404 大字：字重压低 + 字距拉开，做背景层而非抢眼的主视觉 */
export const EXC_CODE =
  'mb-1 text-[76px] leading-none font-bold tracking-[6px] text-[color:var(--brand)] opacity-[0.16] select-none';

export const EXC_CODE_MARK = 'text-[color:var(--brand-light)] opacity-55';

export const EXC_TITLE = 'mt-0 mb-2 text-xl leading-7 font-semibold text-[color:var(--text-strong)]';

export const EXC_DESC =
  'mt-0 mb-6 text-sm leading-[22px] wrap-anywhere text-[color:var(--text-muted)]';

export const EXC_ACTIONS = 'mb-5 flex flex-wrap items-center justify-center gap-3';

const EXC_BTN_BASE =
  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] border border-transparent px-5 text-sm leading-none no-underline transition-[background,border-color,color] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]';

export const EXC_BTN = EXC_BTN_BASE;

export const EXC_BTN_PRIMARY = `${EXC_BTN_BASE} bg-[var(--brand)] text-[color:var(--on-brand)] hover:bg-[var(--brand-hover)]`;

export const EXC_BTN_GHOST = `${EXC_BTN_BASE} border-[var(--border)] bg-transparent text-[color:var(--text-body)] hover:border-[var(--brand)] hover:text-[color:var(--brand)]`;

export const EXC_HOME_LINK =
  'mt-3 inline-flex items-center gap-[5px] text-[13px] text-[color:var(--text-desc)] no-underline hover:text-[color:var(--brand)]';

/** 技术详情：默认收起，展开后限高可滚 */
export const EXC_DETAIL =
  'mt-1 w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] text-left';

export const EXC_DETAIL_HEAD = 'flex items-center justify-between px-3 py-2';

const EXC_DETAIL_ACTION_BASE =
  'inline-flex cursor-pointer items-center gap-[5px] border-none bg-transparent p-0 font-[inherit] text-[13px] text-[color:var(--text-muted)] hover:text-[color:var(--brand)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]';

export const EXC_DETAIL_TOGGLE = EXC_DETAIL_ACTION_BASE;

export const EXC_DETAIL_COPY = EXC_DETAIL_ACTION_BASE;

export const EXC_DETAIL_CARET = 'transition-transform duration-200';

export const EXC_DETAIL_CARET_OPEN = 'rotate-180';

export const EXC_DETAIL_BODY =
  'm-0 max-h-[240px] overflow-auto border-t border-[var(--border)] bg-[var(--card-bg)] p-3 font-mono text-xs leading-5 whitespace-pre-wrap wrap-anywhere text-[color:var(--text-body)]';

export const EXC_FOOTNOTE =
  'm-0 border-t border-[var(--border)] px-3 py-2 text-xs leading-[18px] text-[color:var(--text-desc)]';
