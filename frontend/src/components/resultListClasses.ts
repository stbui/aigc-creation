/**
 * 结果画廊（ResultGalleryPane）与商品结果列表共用loading态的类串 ——
 * 原 `./result-list.css` 转为 Tailwind（2026-11-30 去手写 CSS）。
 *
 * 关键语义保留：
 *   - 窄屏列数一刀切必须用 `[@media(max-width:640px)]:` 任意媒体变体，**不用
 *     `max-[640px]:`**：Tailwind 的 `max-[640px]` 产出 `not all and (width>=640px)`
 *     （即 width<640px，640 整点失效），而原 CSS 的 `max-width` 是闭区间，
 *     e2e 实测口径为「640 整点起 2 列、641 起 3+ 列」（T-023）。
 *   - 覆盖列数用 `!` 后缀保证压过用户选择的 `FC_GALLERY_COLS[n]`（原 CSS 靠
 *     两段类 + 源码顺序实现，Tailwind 无对应机制）。
 *   - `prefers-reduced-motion` 用 `motion-reduce:` 变体。
 *
 * `fc-result-shimmer` keyframes 由本组件原 CSS 定义，迁到 `ui/styles.css`；
 * viral-clone 的 `animations.css` 已就地自带同名 keyframes（同名不同注册处，
 * 互不影响）。
 */

/* ── 加载态（ResultGalleryPane 与 BatchResultList 共用）───────────── */
export const FC_RESULT_LOADING =
  'flex-1 grid place-items-center min-h-[240px] rounded-[var(--radius-panel)] bg-[var(--card-bg)]';

/* ── 操作区（每行张数 + 刷新）────────────────────────────────────── */
/* ≤640 外壳工具栏已竖排（tool-workspace.css 的 .pk-result-toolbar），
   操作区独占一行：列数选择靠左、刷新靠右。覆盖用闭区间媒体变体。 */
export const FC_RESULT_ACTIONS = [
  'flex flex-wrap items-center justify-end gap-[var(--space-8)]',
  'w-full! justify-between! [@media(max-width:640px)]:w-full! [@media(max-width:640px)]:justify-between!',
].join(' ');

export const FC_GRID_SIZE =
  'inline-flex h-[28px] items-center gap-[var(--space-2)] rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--card-bg)] pr-[var(--space-4)] pl-[var(--space-10)]';

export const FC_GRID_SIZE_LABEL =
  'mr-[var(--space-4)] text-xs text-[color:var(--text-desc)]';

export const FC_GRID_SIZE_BTN =
  'min-w-[22px] h-[22px] cursor-pointer rounded-[var(--radius-tag)] border-0 bg-transparent px-[var(--space-4)] text-xs text-[color:var(--text-body)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)] focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--brand-light)]';

export const FC_GRID_SIZE_BTN_ACTIVE =
  'bg-[var(--brand-bg)] font-semibold text-[color:var(--brand)]';

/* ── 分页条（每页固定 24 张）─────────────────────────────────────── */
export const FC_RESULT_PAGER =
  'flex items-center justify-center gap-[var(--space-10)] pt-[var(--space-4)]';

export const FC_PAGER_BTN =
  'inline-flex h-[28px] cursor-pointer items-center gap-[var(--space-4)] rounded-[var(--radius-control)] border border-[var(--border-soft)] bg-[var(--card-bg)] px-[var(--space-10)] text-xs text-[color:var(--text-body)] hover:not-disabled:border-[var(--brand-light)] hover:not-disabled:bg-[var(--brand-bg)] hover:not-disabled:text-[color:var(--brand)] disabled:cursor-not-allowed disabled:opacity-50';

export const FC_PAGER_STATUS =
  'min-w-[84px] text-center text-xs tabular-nums text-[color:var(--text-desc)]';

/* ── 画廊网格 ────────────────────────────────────────────────────── */

/** 用户选择每行 N 张时的 grid-cols（列数由 React 状态决定，不再走 --fc-vars） */
export const FC_GALLERY_COLS: Record<number, string> = {
  3: 'grid-cols-[repeat(3,minmax(0,1fr))]',
  4: 'grid-cols-[repeat(4,minmax(0,1fr))]',
  5: 'grid-cols-[repeat(5,minmax(0,1fr))]',
  6: 'grid-cols-[repeat(6,minmax(0,1fr))]',
};

/** 画廊根：行高按内容（方形缩略图）定，溢出交给滚动 */
export const FC_GALLERY_BASE =
  'flex-1 min-h-0 grid overflow-y-auto grid-cols-[repeat(4,minmax(0,1fr))] auto-rows-max content-start gap-[var(--space-8)] py-0 px-[var(--space-4)] pb-[var(--space-4)]';

/* 窄屏一刀切：≤640 → 2 列、≤480 → 1 列。闭区间媒体变体 + `!`
   保证压过任何列数选择（原 CSS 两段类 + 源码顺序的等价表达）。 */
export const FC_GALLERY_NARROW =
  '[@media(max-width:640px)]:grid-cols-2! [@media(max-width:480px)]:grid-cols-1!';

/* ── 单张图卡 ────────────────────────────────────────────────────── */

export const FC_RESULT_ITEM =
  'relative block w-full cursor-zoom-in overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-3)] bg-[var(--page-bg)] p-0';

/** 图片解码完成前与「生成中占位」同款 shimmer 底，完成后淡入 */
export const FC_RESULT_ITEM_PENDING =
  'bg-[linear-gradient(100deg,var(--tool-surface-11)_20%,var(--tool-surface-7)_40%,var(--tool-surface-11)_60%)] bg-[length:200%_100%] animate-[fc-result-shimmer_1.4s_ease-in-out_infinite] motion-reduce:animate-none';

export const FC_RESULT_ITEM_IMG =
  'block aspect-square w-full object-cover opacity-0 transition-opacity duration-[240ms] ease-[ease] motion-reduce:transition-none';

export const FC_RESULT_ITEM_IMG_LOADED = 'opacity-100';

/** 失败可点重试，保留可点光标但不能是 zoom-in */
export const FC_RESULT_ITEM_FAILED = 'cursor-pointer!';

export const FC_RESULT_ITEM_ERROR =
  'absolute inset-0 flex flex-col items-center justify-center gap-[var(--space-6)] bg-[var(--page-bg)] p-[var(--space-8)] text-center text-xs leading-[18px] text-[color:var(--text-desc)] group-hover/item:bg-[var(--brand-bg)] group-hover/item:text-[color:var(--brand)]';

export const FC_RESULT_ITEM_LOADING =
  'aspect-square flex cursor-default flex-col items-center justify-center gap-[var(--space-8)] border-dashed border-[var(--border)] bg-[linear-gradient(100deg,var(--tool-surface-11)_20%,var(--tool-surface-7)_40%,var(--tool-surface-11)_60%)] bg-[length:200%_100%] text-[color:var(--text-desc)] animate-[fc-result-shimmer_1.4s_ease-in-out_infinite] motion-reduce:animate-none';

export const FC_RESULT_ITEM_LOADING_TIP = 'text-xs leading-[18px]';

export const FC_RESULT_ITEM_MASK =
  'pointer-events-none absolute inset-0 grid place-items-center bg-[var(--media-overlay-soft)] text-[color:var(--card-bg)] opacity-0 transition-opacity duration-[150ms] ease-[ease] group-hover/item:opacity-100 group-focus-visible/item:opacity-100';

/** 缩略图左上角的变体标签；不参与 hover 遮罩，层级压在 mask 之上 */
export const FC_RESULT_ITEM_CAPTION =
  'pointer-events-none absolute top-[8px] left-[8px] z-[1] select-none rounded-[var(--radius-tag)] bg-[var(--media-overlay-label)] px-[7px] py-px text-xs leading-[18px] text-[color:var(--card-bg)]';

export const FC_RESULT_ITEM_PROMPT =
  'pointer-events-none absolute top-[8px] right-[8px] z-[1] inline-flex select-none items-center gap-[3px] rounded-[var(--radius-tag)] bg-[var(--media-overlay-label)] px-[7px] py-px text-xs leading-[18px] text-[color:var(--card-bg)] [@media(max-width:640px)]:bottom-[6px]! [@media(max-width:640px)]:top-auto! [@media(max-width:640px)]:right-[6px]! [@media(max-width:640px)]:px-[var(--space-4)]! [@media(max-width:640px)]:py-[var(--space-2)]!';

export const FC_RESULT_ITEM_PROMPT_TEXT = '[@media(max-width:640px)]:hidden!';

export const FC_PROMPT_VIEW =
  'max-h-[50vh] overflow-y-auto text-[13px] leading-[22px] whitespace-pre-wrap text-[color:var(--text-body)] [overflow-wrap:anywhere]';
