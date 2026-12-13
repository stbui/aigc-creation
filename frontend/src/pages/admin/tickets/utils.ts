/**
 * 工单处理的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 */

import type { TicketStatus } from './types';

export { formatDateTime, formatYuanPlain } from '~/admin-ui/components/admin';
export {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from '~/admin-ui/components/admin';
export { cn } from '~/admin-ui/components/admin';

/** react-query 的错误是 `unknown`；页面只要一段可展示的文案。 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}
export {
  adminAssetHref,
  adminCreditHref,
  adminOrderDetailHref,
  adminOrderHref,
  adminUserDetailHref,
} from '../../../lib/admin-links';
export {
  buildAdminContextLink,
  readAdminActionContext,
  readAdminDone,
} from '../../../lib/admin-context-link';

/**
 * 时间条件的 chip 文案。只填一头时给出「起 / 截至」，否则用户看不出这半截
 * 范围到底排除了哪一侧。
 */
export function dateChipLabel(from: string, to: string): string | null {
  if (from && to) return `时间：${from} ~ ${to}`;
  if (from) return `时间：${from} 起`;
  if (to) return `时间：截至 ${to}`;
  return null;
}

/** 状态流转动作的界面文案（与目标状态一一对应） */
export function transitionLabel(to: TicketStatus): string {
  return to === 'processing'
    ? '受理'
    : to === 'resolved'
      ? '标记已解决'
      : to === 'closed'
        ? '关闭工单'
        : '重新打开';
}
