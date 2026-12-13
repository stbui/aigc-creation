/**
 * 任务监控的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 *
 * 目录内文件不从 `src/lib/*` / `src/admin-ui/lib/*` 直接取东西，一律经由本文件。
 */

import type { AdminTaskRow } from './types';

/* 外部工具转出：目录内文件不直接引 `src/lib/*` */
export { cn } from '~/admin-ui/components/admin';
export { formatBytes, formatDateTime, formatDuration } from '~/admin-ui/components/admin';
export {
  ALL_DATE_VALUE,
  DATE_PRESET_OPTIONS,
  activeDatePreset,
  dateRangeForPreset,
} from '~/admin-ui/components/admin';
export { taskErrorLabel } from '../../../lib/admin-error-codes';
export { toCredits } from '../../../lib/microcredits';
export {
  adminAssetHref,
  adminBillingOrdersHref,
  adminChannelHref,
  adminCreditHref,
  adminModelCallsHref,
  adminOrderHref,
  adminTaskHref,
  adminTasksHref,
  adminUserDetailHref,
} from '../../../lib/admin-links';

/* 跨模块上下文链接 helper */
export { buildAdminContextLink, readAdminDone } from '../../../lib/admin-context-link';

/** 终态：不再变化，可删除。 */
export function isTerminalStatus(status: AdminTaskRow['status']): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled';
}

/** 进行中：仍在排队或执行，可终止。 */
export function isActiveStatus(status: AdminTaskRow['status']): boolean {
  return status === 'queued' || status === 'running';
}

/** 任务短 id: cuid 尾部 8 位。后台表格宽度有限, 全 id 会把列挤到换行 */
export function shortId(id: string): string {
  return id.slice(-8);
}

/** react-query 的 error 是 unknown；页面只展示字符串，统一在这里收口。 */
export function queryErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : fallback;
}

/** 任务表格中的用户侧生成类型名称，避免直接暴露内部能力命名。 */
const CAPABILITY_LABELS: Record<string, string> = {
  free_create: '自由创作',
  template: '写真模板',
  detail_image: '商品详情图',
  sku_image: '商品 SKU 图',
  enhance: '产品精修',
  hot_remake: '爆款复刻',
  multi_fusion: '多图融合',
  local_redraw: '局部重绘',
  remove_watermark: '去除水印',
  image_translate: '图片翻译',
  image_to_video: '图生视频',
  expand: '智能扩图',
};

export function taskCapabilityLabel(capability: string, fallback?: string): string {
  return CAPABILITY_LABELS[capability] ?? fallback ?? capability;
}

/** 结果不明错误码（后端 TASK_ERROR.uncertain），与重试阻断口径一致。 */
export const RESULT_UNCERTAIN_CODE = '42206';

export interface RetryBlock {
  code: NonNullable<AdminTaskRow['retryBlockCode']>;
  reason: string;
}

/**
 * 行是否可重试 —— 优先用后端结论，旧版响应缺字段时按 `42206` 兜底。
 * 返回 null 表示可重试。
 */
export function retryBlockOf(row: AdminTaskRow): RetryBlock | null {
  if (row.retryBlockCode) {
    return {
      code: row.retryBlockCode,
      reason: row.retryBlockedReason ?? '',
    };
  }
  if (row.status === 'failed' && row.errorCode === RESULT_UNCERTAIN_CODE) {
    return {
      code: 'result_uncertain',
      reason: '结果不明的任务不能重试，请核对账单后由用户重新发起生成',
    };
  }
  return null;
}
