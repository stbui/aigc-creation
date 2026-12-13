/**
 * 数据中心页面的 hooks —— 目录内文件的唯一 hooks 入口。
 *
 * 通用登录态 / SEO 从 `src` 转出；只服务本页的取数逻辑直接定义在这里。
 */

import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { StatsOverview } from '../../types/api';
import { statsApi } from './api';

/** 登录态: 未登录不请求需鉴权的统计接口 */
export { useAuth } from '../../context/AuthContext';
/** 路由级 SEO 元信息 */
export { useDocumentMeta } from '../../hooks/useDocumentMeta';

const STATS_KEY = ['stats-overview'] as const;

/**
 * 创作数据总览。
 *
 * 加载失败与「没有统计数据」分开：失败时给出错误文案并保留重试入口；
 * 刷新失败保留上次已加载的数据，不让整页突然消失 —— 这两条都由 react-query
 * 的「失败保留上一份数据」保证，不再手写 loading / error / lastUpdated。
 *
 * 有生成中的创作时每 15 秒后台刷新一次，全部完成后自动停；页面隐藏时不发请求。
 */
export function useStatsOverview(token: string | null) {
  const queryClient = useQueryClient();
  const { data, error, isLoading, isFetching, dataUpdatedAt, refetch } = useQuery<StatsOverview>({
    queryKey: STATS_KEY,
    queryFn: () => statsApi.overview(),
    enabled: Boolean(token),
    refetchInterval: (query) => (query.state.data?.totals.running ? 15_000 : false),
    refetchIntervalInBackground: false,
  });

  /* 缓存键不区分账号：退出登录必须清掉上一账号的快照，避免换号后先看到别人的数 */
  useEffect(() => {
    if (!token) queryClient.removeQueries({ queryKey: STATS_KEY });
  }, [token, queryClient]);

  /* 重试走整页骨架，手动刷新只转局部圈 —— 两种反馈不能共用一个 loading */
  const [retrying, setRetrying] = useState(false);
  const reload = useCallback(async () => {
    setRetrying(true);
    try {
      await refetch();
    } finally {
      setRetrying(false);
    }
  }, [refetch]);
  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  return {
    stats: token ? (data ?? null) : null,
    loading: Boolean(token) && (isLoading || retrying),
    refreshing: isFetching && !isLoading && !retrying,
    lastUpdated: dataUpdatedAt ? new Date(dataUpdatedAt) : null,
    error: error ? (error instanceof Error ? error.message : '创作数据加载失败') : null,
    refresh,
    reload,
  };
}
