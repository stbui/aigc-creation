/**
 * 顶部导航（AppHeader）的类串 —— 原 `./AppHeader.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。顶栏 56px（≤900px 52px）、
 * 动作控件统一 32px 底座。`.app-header-action` 底座供铃铛 / 账户 / 登录注册 /
 * 汉堡按钮共用（见 `notificationBellClasses.ts` 的 `NB_TRIGGER` 与
 * `userAccountMenuClasses.ts`），只在此处定义一次。
 *
 * 断点按 docs/design/standards/responsive-layout.md §1.2：
 * `max-[1201px]:`（≤1200 隐藏余额）、`max-[901px]:`（≤900 移动外壳）、
 * `min-[901px]:max-[1200px]:`（901–1200 收内边距）。
 */

/* ── 顶栏 ─────────────────────────────────────────────────────────── */
export const AH_HEADER =
  'sticky top-0 z-20 flex h-14 items-center gap-6 border-b border-[var(--border-soft)] bg-[var(--card-bg)] px-6 leading-normal transition-[box-shadow,border-color] duration-200 max-[901px]:h-[52px] max-[901px]:gap-3 max-[901px]:px-[14px] min-[901px]:max-[1200px]:px-3';

export const AH_HEADER_SCROLLED = 'shadow-[var(--shadow-3)]';

/* ── 品牌区 ───────────────────────────────────────────────────────── */
export const AH_BRAND =
  'flex shrink-0 items-center gap-2.5 no-underline text-[color:var(--text-strong)]';

export const AH_BRAND_MARK =
  'inline-flex size-8 flex-none overflow-hidden rounded-[var(--radius-control)]';

export const AH_BRAND_MARK_IMG = 'block size-full';

export const AH_BRAND_TEXT = 'text-base font-bold';

/** AI 后缀：品牌紫，与主名「货觉」深色形成层级 */
export const AH_BRAND_AI = 'font-bold text-[color:var(--brand)]';

/* ── 顶部导航 ─────────────────────────────────────────────────────── */
export const AH_TOPNAV =
  'flex flex-1 items-center gap-2.5 max-[901px]:hidden min-[901px]:max-[1200px]:gap-0.5';

export const AH_TOPNAV_ITEM =
  'relative gap-1 has-[>svg]:px-3 max-[1201px]:has-[>svg]:px-1.5 text-[13px] font-bold text-[color:var(--text-muted)] enabled:hover:bg-[var(--brand-bg)] enabled:hover:text-[color:var(--brand)] aria-pressed:text-[color:var(--brand)] aria-pressed:after:absolute aria-pressed:after:inset-x-3 aria-pressed:after:-bottom-3 aria-pressed:after:h-0.5 aria-pressed:after:bg-[var(--brand)] aria-expanded:bg-[var(--brand-bg)] aria-expanded:text-[color:var(--brand)] aria-expanded:[&_svg]:rotate-180 motion-safe:[&_svg]:transition-transform';

export const AH_TOPNAV_ITEM_ROW =
  'flex min-h-9 items-center gap-2.5 rounded-[var(--radius-control)] px-3 text-[13px] whitespace-nowrap text-[color:var(--text-strong)] no-underline hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)] focus-visible:bg-[var(--brand-bg)] aria-[current=page]:text-[color:var(--brand)]';

/** 顶栏动作控件统一底座：32px 高、透明底、悬停品牌淡紫 */
export const AH_HEADER_ACTION =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border-0 bg-transparent p-0 font-[inherit] text-[color:var(--text-muted)] transition-[background,color] duration-[180ms] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)]';

/** guest「登录/注册」纯文字钮（线上实拍 #workspace-logout） */
export const AH_GUEST_LOGIN = 'rounded-[6px] p-2 text-[13px] font-bold';

export const AH_HEADER_RIGHT = 'ml-auto flex items-center gap-2';

export const AH_HEADER_DIVIDER =
  'h-4 w-px flex-none bg-[var(--border)] max-[1201px]:hidden max-[901px]:hidden';

/* ── 余额胶囊 ─────────────────────────────────────────────────────── */
export const AH_QUOTA =
  'inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border)] bg-[var(--card-bg)] px-3 text-xs whitespace-nowrap no-underline text-[color:var(--text-muted)] transition-[background,border-color,color] duration-[180ms] hover:border-[var(--brand)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)] [&_svg]:flex-none [&_svg]:text-[color:var(--text-desc)] [&_svg]:transition-colors [&:hover_svg]:text-[color:var(--brand)] max-[1201px]:hidden max-[901px]:hidden';

export const AH_QUOTA_NUM =
  'text-[13px] font-bold text-[color:var(--text-strong)] tabular-nums transition-colors [&:hover~*]:text-[color:var(--brand)]';

export const AH_QUOTA_LABEL = 'text-inherit';

/* ── 移动端汉堡按钮：仅 ≤900px 显示 ───────────────────────────────── */
export const AH_MOBILE_TOGGLE =
  'hidden size-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border-0 bg-transparent text-[color:var(--wb-text)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--brand)] max-[901px]:inline-flex';

/* ── 顶部分类预览 ───────────────────────────────────────────────── */
export const AH_TOPNAV_DROPDOWN =
  'grid w-max min-w-44 max-h-[var(--radix-popover-content-available-height)] gap-x-2 overflow-y-auto rounded-[var(--radius-card)] border-[var(--border-soft)] bg-[var(--card-bg)] p-2 shadow-[var(--shadow-3)] max-[901px]:hidden motion-reduce:animate-none data-[state=closed]:animate-none';
