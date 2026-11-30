import { useCallback } from 'react';
import { adminApiLogsApi } from './api';
import type { ApiLogDetailView } from './types';

/**
 * 查询单条调用记录（ShowView 的取数 hook，scheme 名 `useOne`）。
 *
 * 列表只带基础字段，请求 / 响应报文只有详情接口才有 —— 一页 50 条各自可能带上
 * 百 KB 的上游响应，列表不值得为它们背体积。所以详情必须按 id 单查，不能
 * `rows.find`：深链 / 列表点开时目标不一定在当前筛选页的行里。
 *
 * 底层仍是 AdminDrawer 的 `useDetailData`（关闭即清空、加载骨架、失败重试、请求
 * 竞态用自增序号丢弃过期响应）：本 hook 只负责「按 detailId 拼出 fetcher」这一段
 * 本域形状，不重写取数 / 竞态 / 失败语义。
 */
export function useOne(detailId: string | null) {
  return useCallback<() => Promise<ApiLogDetailView>>(async () => {
    if (!detailId) throw new Error('调用记录不存在');
    return adminApiLogsApi.detail(detailId);
  }, [detailId]);
}