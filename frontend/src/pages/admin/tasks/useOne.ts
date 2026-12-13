import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getDetail } from './api';
import { TASKS_QUERY_KEY } from './constants';
import type { AdminTaskDetail } from './types';

/**
 * 查询单条任务（ShowView 的取数 hook，scheme 名 `useOne`）。
 *
 * 直链 / 列表点开详情时目标任务不一定在当前筛选页的行里，必须按 id 单查；
 * `detailId` 为空时返回的 fetcher 抛错，由 AdminModal 收口（弹窗本就关闭）。
 *
 * 开关、骨架与失败重试仍由 AdminModal 的 `useDetailData` 持有；这里只把请求
 * 接到 react-query 缓存：同一任务在 `staleTime` 内重复打开复用上次结果，
 * 写操作失效 `TASKS_QUERY_KEY` 时一并丢弃。
 */
export function useOne(detailId: string | null) {
  const queryClient = useQueryClient();

  return useCallback<() => Promise<AdminTaskDetail>>(async () => {
    if (!detailId) throw new Error('任务不存在');
    return queryClient.query({
      queryKey: [TASKS_QUERY_KEY, 'detail', detailId],
      queryFn: () => getDetail(detailId),
      staleTime: 30_000,
    });
  }, [detailId, queryClient]);
}
