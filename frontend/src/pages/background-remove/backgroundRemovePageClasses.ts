/**
 * 一键抠图页面的骨架皮肤 —— 原 `./style.css` 的整页覆盖逐条转为 Tailwind。
 *
 * 本页共用工具页骨架（`ToolShell` 的 `.pk-workspace`），差异只有三处：
 *   1. 桌面固定两栏 `432px + minmax(560px,1fr)`（无历史栏）；901–1366 收成
 *      `minmax(340px,420px)`；≤900 单列文档流，结果栏至少 720px；
 *   2. 结果区没有内边距，抠图编辑器要铺满整块；
 *   3. 色卡标题行走 `ToolWidgets.css` 的页面级选择器（`.background-color-card`），
 *      该文件按页名挂规则，本次保留（不属于本页样式表）。
 *
 * 为什么仍然需要 `!`：`styles/tool-workspace.css` 未进 `@layer`，未分层规则
 * 优先于 Tailwind 的 `@layer utilities`；页面类只表达差异，必须显式压过骨架。
 * 断点写法统一 `max-[901px]:`（= `width < 901px`，即 ≤900 的闭区间），
 * 见 docs/design/standards/responsive-layout.md §1.2。
 */

const ROOT = [
  // 定高两栏 + 无历史栏：432 / 560-1fr
  'box-border h-[calc(100vh_-_var(--workspace-topbar-height))]! min-h-0! max-h-[calc(100vh_-_var(--workspace-topbar-height))]!',
  'p-[var(--space-16)]! gap-[var(--space-16)]!',
  'grid-cols-[432px_minmax(560px,1fr)]! grid-rows-[minmax(0,1fr)]! items-stretch!',
  'bg-[var(--page-bg)]! text-[color:var(--wb-text)]! overflow-hidden!',
  // 两栏铺满轨道
  '[&_.pk-input-pane]:h-full! [&_.pk-input-pane]:w-full! [&_.pk-input-pane]:min-h-0!',
  '[&_.pk-result-pane]:h-full! [&_.pk-result-pane]:w-full! [&_.pk-result-pane]:min-h-0!',
  // 结果栏去掉白底卡片外观，交给抠图编辑器自己铺满
  '[&_.pk-result-pane-editor]:overflow-hidden!',
  // 空态：透明底、无圆角，演示视频自带底色
  '[&_.pk-preview-placeholder]:rounded-none! [&_.pk-preview-placeholder]:bg-transparent!',
  // 901–1366：控制列上限收一档，色卡标题字号降一档
  'min-[901px]:max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!',
  'min-[901px]:max-[1367px]:[&_.pk-section-title]:text-xs!',
].join(' ');

const MOBILE = [
  // ≤900：单列文档流，撤销负边距逃逸
  'max-[901px]:-mx-[16px]! max-[901px]:-mt-[16px]! max-[901px]:-mb-[24px]! max-[901px]:h-auto!',
  'max-[901px]:max-h-none! max-[901px]:min-h-0! max-[901px]:w-auto!',
  'max-[901px]:grid-cols-1! max-[901px]:grid-rows-[auto]! max-[901px]:content-start!',
  'max-[901px]:gap-3! max-[901px]:p-[var(--space-16)]! max-[901px]:overflow-visible!',
  'max-[901px]:[&_.pk-input-pane]:block! max-[901px]:[&_.pk-input-pane]:h-max!',
  'max-[901px]:[&_.pk-input-pane]:w-full! max-[901px]:[&_.pk-input-pane]:min-h-0!',
  'max-[901px]:[&_.pk-result-pane]:block! max-[901px]:[&_.pk-result-pane]:h-auto!',
  'max-[901px]:[&_.pk-result-pane]:min-h-[720px]! max-[901px]:[&_.pk-result-pane]:w-full!',
  'max-[901px]:[&_.pk-form-card]:block! max-[901px]:[&_.pk-form-card]:h-auto!',
  'max-[901px]:[&_.pk-form-scroll]:mb-3! max-[901px]:[&_.pk-form-scroll]:grid!',
  'max-[901px]:[&_.pk-form-scroll]:flex-none! max-[901px]:[&_.pk-form-scroll]:overflow-visible!',
  'max-[901px]:[&_.pk-submit-actions]:px-3.5! max-[901px]:[&_.pk-submit-actions]:pt-3! max-[901px]:[&_.pk-submit-actions]:pb-3.5!',
  'max-[901px]:[&_.background-color-card]:min-h-[176px]!',
  // ≤640 / ≤480：继续收内边距
  'max-[641px]:-mx-[12px]! max-[641px]:-mt-[14px]! max-[641px]:-mb-[20px]!',
  'max-[481px]:-mx-[10px]! max-[481px]:-mt-[12px]! max-[481px]:-mb-[16px]!',
].join(' ');

/** 传给 `ToolShell.pageClass` 的完整骨架类串 */
export const BACKGROUND_REMOVE_PAGE = `${ROOT} ${MOBILE}`;
