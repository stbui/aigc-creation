import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import type { AdminAlertsResult } from '../types/api';

/**
 * 告警中心的数据源，顶栏铃铛与 `/admin/alerts` 页共用。
 *
 * 取数交给 react-query：60 秒轮询、页面隐藏时不打接口、失败保留上一次数据、
 * 切回标签页立刻补一次，都由库保证，不再手写请求序号与 visibilitychange。
 * 两级消费者共用同一个缓存键，同一份快照不会各拉一遍。
 */
const ALERTS_KEY = ['admin-alerts'] as const;

export function useAdminAlerts() {
  const { data, error, isLoading, refetch } = useQuery<AdminAlertsResult>({
    queryKey: ALERTS_KEY,
    queryFn: () => adminApi.alerts(),
    refetchInterval: 60_000,
    /* 后台标签页不发请求；切回可见时由下面的 refetchOnWindowFocus 补一次 */
    refetchIntervalInBackground: false,
    /* 全局默认关掉了聚焦重取，这里恢复原行为：切回标签页立即刷新 */
    refetchOnWindowFocus: true,
  });

  /* 只有手动刷新（重试按钮）点亮加载态；后台轮询静默，不闪转圈 */
  const [manualLoading, setManualLoading] = useState(false);
  const reload = useCallback(async () => {
    setManualLoading(true);
    try {
      await refetch();
    } finally {
      setManualLoading(false);
    }
  }, [refetch]);

  return {
    data: data ?? null,
    error: error ? (error instanceof Error ? error.message : '告警加载失败') : null,
    loading: isLoading || manualLoading,
    reload,
  };
}
