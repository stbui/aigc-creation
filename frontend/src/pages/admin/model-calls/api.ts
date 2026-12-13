/**
 * 调用记录管理的接口入口 —— 本目录唯一的取数来源。
 *
 * 约定：`model-calls/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 *
 * 调用记录本来就是本模块自己的域（数据源 `/admin/api-logs`），列表与详情在下面
 * 直接落到 `request`：路径、查询条件与过滤规则一目了然，缓存键与请求函数之间
 * 不再隔一层同名对象。要借其他域的接口时，同样在这里从 `src/lib/api` 转入后
 * 原样转出，业务文件仍只认本文件的导出名。
 */

import { request, toQuery } from '../../../lib/api';
import type { ApiLogDetailView, ApiLogListResult, ApiLogQueryParams } from './types';

/** 列表：逐次留痕的上游调用，分页由调用方给。 */
export function getList(params: ApiLogQueryParams = {}): Promise<ApiLogListResult> {
  return request<ApiLogListResult>(`/admin/api-logs${toQuery(params)}`);
}

/**
 * 单条详情，含请求 / 响应报文。
 *
 * 报文只在详情里下发：列表一次几十行，每条都可能带上百 KB 的上游响应，为展示
 * 「状态与耗时」不值得整页读一遍大字段。
 */
export function getDetail(id: string): Promise<ApiLogDetailView> {
  return request<ApiLogDetailView>(`/admin/api-logs/${encodeURIComponent(id)}`);
}
