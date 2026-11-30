import { useEffect, useState } from 'react';
import { adminChannelsApi, adminUserGroupsApi } from './api';
import { useAdminResource } from './hooks';
import type { ChannelOrderItemView, UserGroupView } from './types';

/**
 * 用户分组列表：整表拉取（客户端渲染，数据量小）+ 渠道目录（表单勾选用）。
 *
 * 与 products / credits 同构 —— 用 `useAdminResource` 一次性取全表，翻页与
 * 筛选都在客户端做。渠道目录只在表单里用来把 channelId 映射成可读名字，加载
 * 失败不影响分组列表本身，吞掉错误即可。
 */
export function useList() {
  const { data, loading, error, reload } = useAdminResource<UserGroupView[]>(() =>
    adminUserGroupsApi.list(),
  );
  const rows = data ?? [];

  const [channels, setChannels] = useState<ChannelOrderItemView[]>([]);
  useEffect(() => {
    void adminChannelsApi.order().then((res) => setChannels(res.items)).catch(() => undefined);
  }, []);

  return { rows, data, loading, error, reload, channels };
}
