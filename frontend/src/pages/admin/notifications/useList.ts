import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminNotificationsApi } from './api';
import { NOTIFICATIONS_QUERY_KEY } from './constants';
import { queryErrorMessage } from './utils';

/**
 * 消息模板取数（scheme 名 `useList`）。
 *
 * 模板总量小（内置 5 条 + 运营自建），后端一次全量返回，因此不做分页：分页器
 * 只会在「只有一页」时占掉一整行。
 *
 * 广播发送、投递通道状态、测试邮件是另外三块互不相干的数据，各有自己的失败域
 * （见页面注释），不并入本 hook —— 通道读失败不能被模板列表的刷新拖成同一态。
 *
 * 取数由 react-query 持有：模板列表挂 `NOTIFICATIONS_QUERY_KEY`，编辑保存后页面
 * 调 `reload` 失效该键根，列表随即可见新正文。
 */
export function useList() {
  const queryClient = useQueryClient();
  const { data, isFetching, error } = useQuery({
    queryKey: [NOTIFICATIONS_QUERY_KEY, 'templates'],
    queryFn: () => adminNotificationsApi.templates(),
  });

  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });
  }, [queryClient]);

  return {
    templates: data ?? [],
    loading: isFetching,
    error: queryErrorMessage(error, '模板加载失败，请稍后刷新'),
    reload,
  };
}
