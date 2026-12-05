/**
 * 商品 SKU 图工作台的页面骨架类。
 *
 * 原 ./style.css 的骨架覆盖已逐条转为 Tailwind 工具类。共享
 * styles/tool-workspace.css 未进 @layer，未分层规则优先于 @layer utilities，
 * 因此每条覆盖都带 `!` 后缀，保持与原页面选择器同等的强制力。
 *
 * 规则按原生效顺序排列：基础 > ≤1366 > 901–1366 > ≤900 > ≤480。
 */

const ROOT = [
  // 原 .pk-workspace.product-sku-page
  'box-border h-[calc(100vh_-_var(--workspace-topbar-height))]! min-h-[620px]!',
  'grid grid-cols-[minmax(360px,432px)_minmax(0,1fr)_192px]! grid-rows-[minmax(0,1fr)]!',
  'gap-[var(--space-12)]! p-[var(--space-16)]! overflow-hidden!',
  'bg-[var(--page-bg)]! text-[color:var(--text-strong)]!',
  // 原 .product-sku-page .pk-input-pane / .pk-form-scroll
  '[&_.pk-input-pane]:w-full!',
  '[&_.pk-form-scroll]:gap-[var(--space-10)]!',
  '[&_.pk-form-scroll]:[overscroll-behavior:contain]!',
  '[&_.pk-form-scroll]:[scrollbar-gutter:stable]! [&_.pk-form-scroll]:[scrollbar-width:thin]!',
  '[&_.pk-form-scroll::-webkit-scrollbar]:w-[6px]!',
  '[&_.pk-form-scroll::-webkit-scrollbar-thumb]:rounded-[var(--radius-pill)]!',
  '[&_.pk-form-scroll::-webkit-scrollbar-thumb]:bg-[var(--border)]!',
].join(' ');

const NARROW_DESKTOP = [
  // ≤1366 两栏（原规则同时覆盖 .pk-workspace-trailing / -collapsed）
  'max-[1366px]:grid-cols-[216px_minmax(0,1fr)]!',
  'max-[1366px]:[&_.product-sku-history-float-toggle]:z-[91]!',
  'max-[1366px]:[&_.product-sku-history-float-toggle]:grid!',
  // 901–1366 设置条两段式
  'min-[901px]:max-[1366px]:min-h-0! min-[901px]:max-[1366px]:px-[var(--space-24)]!',
  'min-[901px]:max-[1366px]:[&_.pk-input-pane]:h-full!',
  'min-[901px]:max-[1366px]:[&_.pk-form-card]:h-full!',
  'min-[901px]:max-[1366px]:[&_.pk-form-scroll]:overflow-x-hidden!',
  'min-[901px]:max-[1366px]:[&_.pk-form-scroll]:overflow-y-auto!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:h-auto!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:min-h-[34px]!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:flex-wrap!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:gap-[var(--space-6)]!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:px-[var(--space-10)]!',
  'min-[901px]:max-[1366px]:[&_[data-testid=tool-settings-trigger]]:py-[var(--space-8)]!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-label]]:[flex:0_0_100%]!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:[flex:1_1_0]!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:min-w-0!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:h-6!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:justify-center!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:px-[var(--space-6)]!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chip]]:text-xs!',
  'min-[901px]:max-[1366px]:[&_[data-slot=tool-settings-chevron]]:[flex:0_0_14px]!',
].join(' ');

const MOBILE = [
  // ≤900 单列文档流
  'max-[900px]:h-auto! max-[900px]:min-h-0!',
  'max-[900px]:grid-cols-[minmax(0,1fr)]! max-[900px]:grid-rows-[auto]!',
  'max-[900px]:grid-auto-rows-[auto]! max-[900px]:items-start!',
  'max-[900px]:gap-[var(--space-10)]!',
  'max-[900px]:pt-[var(--space-12)]! max-[900px]:pr-[var(--space-16)]!',
  'max-[900px]:pb-[var(--space-24)]! max-[900px]:pl-[var(--space-16)]!',
  'max-[900px]:overflow-visible!',
  'max-[900px]:[&_.pk-input-pane]:h-auto! max-[900px]:[&_.pk-form-card]:h-auto!',
  'max-[900px]:[&_.pk-form-scroll]:h-auto!',
  'max-[900px]:[&_.pk-input-pane]:overflow-visible!',
  'max-[900px]:[&_.pk-form-card]:overflow-visible!',
  'max-[900px]:[&_.pk-form-scroll]:overflow-visible!',
  // ≤480
  'max-[480px]:p-[var(--space-8)]!',
].join(' ');

/** 传给 ToolShell.pageClass 的完整骨架类串 */
export const SKU_PAGE_CLASSES = `${ROOT} ${NARROW_DESKTOP} ${MOBILE}`;
