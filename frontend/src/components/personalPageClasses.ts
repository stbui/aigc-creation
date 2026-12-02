/**
 * PersonalPage 的类串 —— 原 `./PersonalPage.css` 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。个人域（账户 / 积分 / 订单 /
 * 工单 / 邀请 / 数据中心）统一骨架，只收敛页面级结构。
 */

const PP_ROOT_BASE = 'box-border block w-full px-0 pt-1 pb-12';

export const PP_ROOT = `${PP_ROOT_BASE} mx-auto max-w-[1120px] max-[900px]:pb-8`;

export const PP_ROOT_NARROW = 'max-w-[820px]!';

export const PP_BACK = 'mb-2! -ml-2! text-[color:var(--text-muted)]!';

export const PP_HEAD =
  'mb-5 flex items-start justify-between gap-4 max-[900px]:mb-4 max-[900px]:flex-col max-[900px]:gap-2.5';

export const PP_HEADING = 'flex min-w-0 flex-col gap-1.5';

export const PP_TITLE =
  'm-0 text-[28px] leading-9 font-bold text-[color:var(--text-strong)] max-[640px]:text-[24px] max-[640px]:leading-8';

export const PP_DESC = 'text-[13px] leading-5 text-[color:var(--text-muted)]!';

export const PP_EXTRA =
  'flex flex-none items-center gap-2 max-[900px]:w-full max-[900px]:flex-wrap max-[900px]:[&>[data-slot=button]:first-child]:min-w-0 max-[900px]:[&>[data-slot=button]:first-child]:flex-[1_1_auto]';

export const PP_BODY = 'flex min-w-0 flex-col gap-4';
