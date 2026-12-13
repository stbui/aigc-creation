/**
 * 系统信息快照的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`performance/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request } from '../../../lib/api';
import type { AdminSystemPerformance } from './types';

/**
 * 系统信息快照（只读）。
 *
 * 与系统设置分家走独立端点：设置接口的职责是读写运行时配置，把宿主机 /
 * 数据库元信息 / 调用耗时塞进去会让「保存设置」与「采集指标」互相拖累。
 */
export const adminSystemPerformanceApi = {
  read: () => request<AdminSystemPerformance>('/admin/system-performance'),
};
