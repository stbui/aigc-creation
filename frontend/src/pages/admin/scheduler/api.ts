/**
 * 定时任务的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`scheduler/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 任务状态与手动触发是本模块自己的端点；系统设置（`adminSettingsApi`）由设置页
 * 属主，从其 `api.ts` 转入后转出。
 */

import { request } from '../../../lib/api';
import type { AdminSchedulerStatus } from './types';

export { adminSettingsApi } from '../settings/api';

/**
 * 定时任务 (B-90)。
 *
 * 手动触发只开放低风险任务 —— 后端白名单控制，前端不自行判断哪些能跑。
 */
export const adminSchedulerApi = {
  status: () => request<AdminSchedulerStatus>('/admin/scheduler/status'),

  run: (task: string) =>
    request<{ name: string; status: 'succeeded' | 'failed' | 'skipped'; reason?: string }>(
      `/admin/scheduler/run?task=${task}`,
      { method: 'POST' },
    ),
};
