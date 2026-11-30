import { useAdminResource } from './hooks';
import { adminNotificationsApi } from './api';
import type { MessageTemplateItem } from '../../../types/api';

/**
 * 消息模板取数（scheme 名 `useList`）。
 *
 * 模板总量小（内置 5 条 + 运营自建），后端一次全量返回，因此不做分页：分页器
 * 只会在「只有一页」时占掉一整行。
 *
 * 广播发送、投递通道状态、测试邮件是另外三块互不相干的数据，各有自己的失败域
 * （见页面注释），不并入本 hook —— 通道读失败不能被模板列表的刷新拖成同一态。
 */
export function useList() {
  const { data, loading, error, reload } = useAdminResource<MessageTemplateItem[]>(() =>
    adminNotificationsApi.templates(),
  );

  return {
    templates: data ?? [],
    loading,
    error,
    reload,
  };
}