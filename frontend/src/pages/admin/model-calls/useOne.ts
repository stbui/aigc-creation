import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getDetail } from './api';
import { MODEL_CALLS_QUERY_KEY } from './constants';
import type { ApiLogDetailView } from './types';

/**
 * 查询单条调用记录（ShowView 的取数 hook，scheme 名 `useOne`）。
 *
 * 列表只带基础字段，请求 / 响应报文只有详情接口才有 —— 一页 50 条各自可能带上
 * 百 KB 的上游响应，列表不值得为它们背体积。所以详情必须按 id 单查，不能
 * `rows.find`：深链 / 列表点开时目标不一定在当前筛选页的行里。
 *
 * 开关、骨架与失败重试仍由 AdminDrawer 的 `useDetailData` 持有；这里只把请求接到
 * react-query 缓存：同一条记录在 `staleTime` 内重复打开复用上次结果，避免每次点开
 * 都重读一次报文。
 */
export function useOne(detailId: string | null) {
  const queryClient = useQueryClient();

  return useCallback<() => Promise<ApiLogDetailView>>(async () => {
    if (!detailId) throw new Error('调用记录不存在');
    return queryClient.query({
      queryKey: [MODEL_CALLS_QUERY_KEY, 'detail', detailId],
      queryFn: () => getDetail(detailId),
      staleTime: 30_000,
    });
  }, [detailId, queryClient]);
}
