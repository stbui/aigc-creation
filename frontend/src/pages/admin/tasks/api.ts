/**
 * 任务监控的接口入口 —— 本目录唯一的取数来源。
 *
 * 约定：`tasks/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 两类端点分开处理：
 * - 本模块自己的端点（`/admin/tasks/*`）在下面直接落到 `request`，路径、查询
 *   条件与过滤规则一目了然，缓存键与请求函数之间不再隔一层同名对象；
 * - 属于其他域的端点（调用记录、生成账单）从其属主页面的 `api.ts` 转入后原样
 *   转出，不复写第二份请求实现，业务文件也就不会绕过本文件去拿别人域的接口。
 */

import { assetThumbUrl, request, toAbsoluteUrl, toQuery } from '../../../lib/api';
import type { TaskListParams } from './constants';
import type { AdminTaskDetail, AdminTaskListResult, BatchSummary, TaskActionKind } from './types';

/*
 * 跨域取数与静态资源地址：本目录使用方一律从这里取。
 * 缩略图 / 绝对地址不属于取数，但同属外部依赖，一并收口。
 */
export { adminBillingOrdersApi } from '../billing-orders/api';
export { getList as listModelCalls } from '../model-calls/api';
export { assetThumbUrl, toAbsoluteUrl };

/** 列表。响应同时带回拥堵指标、能力分面与失败分组，页面不再单独拉 stats。 */
export function getList(params: TaskListParams): Promise<AdminTaskListResult> {
  return request<AdminTaskListResult>(`/admin/tasks${toQuery(params)}`);
}

/** 单条任务详情（直链与列表点开共用）。 */
export function getDetail(id: string): Promise<AdminTaskDetail> {
  return request<AdminTaskDetail>(`/admin/tasks/${id}`);
}

/** 失败重试：后端新建任务而非原地复活，返回新任务 id。 */
export function retryTask(id: string): Promise<{ taskId: string; retriedFromId: string }> {
  return request<{ taskId: string; retriedFromId: string }>(`/admin/tasks/${id}/retry`, {
    method: 'POST',
  });
}

/** 终止等待中 / 执行中的任务。 */
export function cancelTask(id: string): Promise<{ id: string; status: string; errorCode: string }> {
  return request<{ id: string; status: string; errorCode: string }>(`/admin/tasks/${id}/cancel`, {
    method: 'POST',
  });
}

/** 删除任务及其产出。仅已结束任务可删。 */
export function removeTask(id: string): Promise<{ id: string; removedAsset: boolean }> {
  return request<{ id: string; removedAsset: boolean }>(`/admin/tasks/${id}`, {
    method: 'DELETE',
  });
}

/** 批量重试 / 终止 / 删除。状态限制逐条生效，成功与失败逐条回传。 */
export function batchTasks(ids: string[], action: TaskActionKind): Promise<BatchSummary<unknown>> {
  return request<BatchSummary<unknown>>('/admin/tasks/batch', {
    method: 'POST',
    body: { ids, action },
  });
}
