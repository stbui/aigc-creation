/**
 * ToolExamplePanel（商品主图 / 商品详情 / 爆款复刻「功能示例」）样式 ——
 * 原 `./styles/product-detail-kit.css` 转为 Tailwind。
 *
 * 关键语义保留：
 *   - 后代元素选择器（`.pd-demo-intro h3` / `.pd-demo-step strong` 等）
 *     改用 `[&_h3]:` / `[&_strong]:` 任意变体挂在父级上，子元素不再需要单独类。
 *   - 媒体查询用闭区间 `[@media(max-width:900px)]:` / `[@media(max-width:640px)]:`
 *   - 已废弃的 `.pd-demo-slices` / `.pd-demo-slices--suite`（页面已改 Tailwind）不迁移。
 */

export const PD_DEMO =
  'flex-1 min-w-0 min-h-0 overflow-y-auto flex flex-col gap-[18px] p-5 bg-[var(--card-bg)] rounded-[var(--radius-panel)] [@media(max-width:900px)]:overflow-visible [@media(max-width:640px)]:p-4';

export const PD_DEMO_INTRO =
  '[&_h3]:m-0 [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:tracking-[-0.2px] [&_h3]:text-[color:var(--text-strong)] [&>p]:m-[6px_0_0] [&>p]:text-[13px] [&>p]:leading-[1.7] [&>p]:text-[color:var(--text-muted)]';

export const PD_DEMO_STEPS =
  'mt-4 mx-0 mb-0 p-0 list-none grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[10px] [@media(max-width:900px)]:grid-cols-1';

export const PD_DEMO_STEP =
  'flex gap-[10px] rounded-[var(--radius-control)] bg-[var(--surface)] [&_strong]:block [&_strong]:text-[12.5px] [&_strong]:font-semibold [&_strong]:leading-5 [&_strong]:text-[color:var(--text-body)] [&_small]:block [&_small]:leading-[1.6] [&_small]:text-[color:var(--text-desc)]';

export const PD_DEMO_STEP_NO =
  'flex-none font-bold leading-5 text-[color:var(--brand)]';

export const PD_DEMO_CARDS = 'grid gap-[14px]';

export const PD_DEMO_CARD =
  'p-[14px] border border-[var(--border)] rounded-[var(--radius-card)]';

export const PD_DEMO_CARD_HEAD =
  'flex items-center justify-between gap-3 mb-3 [&_h4]:flex [&_h4]:items-center [&_h4]:gap-2 [&_h4]:m-0 [&_h4]:text-[13.5px] [&_h4]:font-semibold [&_h4]:text-[color:var(--text-strong)]';

export const PD_DEMO_DOT = 'w-[7px] h-[7px] rounded-full bg-[var(--brand)]';

export const PD_DEMO_TAG =
  'flex-none py-[2px] px-[9px] rounded-[var(--radius-pill)] bg-[var(--brand-bg)] text-[color:var(--brand)] font-semibold';

export const PD_DEMO_SOURCE =
  'grid grid-cols-[150px_minmax(0,1fr)] gap-4 items-start [@media(max-width:900px)]:grid-cols-[96px_minmax(0,1fr)] [@media(max-width:640px)]:grid-cols-1';

export const PD_DEMO_SHOT =
  'relative m-0 border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden bg-[var(--card-bg)] [@media(max-width:640px)]:w-[132px] [&_img]:block [&_img]:w-full [&_img]:aspect-square [&_img]:object-contain [&_figcaption]:absolute [&_figcaption]:left-2 [&_figcaption]:bottom-2 [&_figcaption]:rounded-[var(--radius-pill)] [&_figcaption]:bg-[color-mix(in_srgb,var(--text-strong)_68%,transparent)] [&_figcaption]:text-[color:var(--card-bg)]';

export const PD_DEMO_FACTS =
  'm-0 p-0 list-none grid gap-[7px] text-[12.5px] leading-[1.65] text-[color:var(--text-muted)] [&_strong]:font-semibold [&_strong]:text-[color:var(--text-body)]';

export const PD_DEMO_NOTE = 'm-0 text-[color:var(--text-desc)]';