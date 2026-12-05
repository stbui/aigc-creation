/**
 * 一键抠图页面的 `SplitPanel` 覆盖 —— 页面只声明骨架差异。
 *
 * `SplitPanel` 已承担定高、内边距、单行栅格与 ≤900 单列；本页只补两处：
 *   1. 桌面左栏 432 + 右栏自适应，901–1366 收成 340–420；
 *   2. 色卡标题在平板档降一档字号，移动端保留色卡最小高度。
 *
 * 覆盖类必须带 `!`：`SplitPanel` 的栅格与 `tool-workspace.css` 的未分层规则
 * 都按普通优先级参与，页面差异需要显式压过。断点统一写 `max-[901px]`
 * （= width < 901px，即 ≤900 的闭区间），见
 * docs/design/standards/responsive-layout.md §1.2。
 */

const PAGE_COLUMNS = [
  'items-stretch! min-h-0! overflow-hidden! max-[901px]:overflow-visible!',
  'bg-[var(--page-bg)]! text-[color:var(--wb-text)]!',
  'grid-cols-[432px_minmax(0,1fr)]!',
  'max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!',
  'max-[901px]:grid-cols-1!',
].join(' ');

const PAGE_TABLET = 'min-[901px]:max-[1367px]:[&_.pk-section-title]:text-xs!';

const PAGE_MOBILE = [
  'max-[901px]:gap-3!',
  'max-[901px]:p-[var(--space-16)]!',
  // 结果编辑器在单列文档流里没有桌面行高可继承，按原页面保留 720px 舞台。
  'max-[901px]:[&_[data-slot=tool-result-pane]]:h-auto!',
  'max-[901px]:[&_[data-slot=tool-result-pane]]:min-h-[720px]!',
  'max-[901px]:[&_[data-slot=tool-result-pane]]:w-full!',
  'max-[901px]:[&_.pk-form-scroll]:mb-3!',
  'max-[901px]:[&_.pk-form-scroll]:flex-none!',
  'max-[901px]:[&_[data-slot=tool-submit-bar]]:px-3.5!',
  'max-[901px]:[&_[data-slot=tool-submit-bar]]:pt-3!',
  'max-[901px]:[&_[data-slot=tool-submit-bar]]:pb-3.5!',
  'max-[901px]:[&_.background-color-card]:min-h-[176px]!',
].join(' ');

/** 传给 `SplitPanel.className` 的完整覆盖类串 */
export const BACKGROUND_REMOVE_PAGE = `${PAGE_COLUMNS} ${PAGE_TABLET} ${PAGE_MOBILE}`;
