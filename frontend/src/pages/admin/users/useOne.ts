import { useCallback } from 'react';
import { adminUsersApi } from './api';
import type { AdminUserDetail } from './types';

/**
 * 查询单条用户（ShowView 的取数 hook，scheme 名 `useOne`）。
 *
 * 深链 / 列表点开详情时目标用户不一定在当前筛选页的行里，必须按 id 单查，
 * 不能 `rows.find` —— 否则深链进来的用户会被判成「不存在」。`detailId` 为空
 * 时返回的 fetcher 抛错，由 AdminDrawer 的 DetailBody 收口（抽屉本就关闭）。
 *
 * 底层仍是 AdminDrawer 的 `useDetailData`（关闭即清空、加载骨架、失败重试、
 * 请求竞态用自增序号丢弃过期响应）：本 hook 只负责「按 detailId 拼出 fetcher」
 * 这一段本域形状，不重写取数 / 竞态 / 失败语义。
 */
export function useOne(detailId: string | null) {
  return useCallback<() => Promise<AdminUserDetail>>(async () => {
    if (!detailId) throw new Error('用户不存在');
    return adminUsersApi.detail(detailId);
  }, [detailId]);
}
