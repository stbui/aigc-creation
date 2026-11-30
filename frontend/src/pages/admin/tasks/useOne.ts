import { useCallback } from 'react';
import { adminTasksApi } from './api';
import type { AdminTaskDetail } from './types';

/**
 * 查询单条任务（ShowView 的取数 hook，scheme 名 `useOne`）。
 *
 * 直链 / 列表点开详情时目标任务不一定在当前筛选页的行里，必须按 id 单查；
 * `detailId` 为空时返回的 fetcher 抛错，由 AdminModal 收口（弹窗本就关闭）。
 *
 * 底层是 AdminModal 的 `useDetailData`（关闭即清空、加载骨架、失败重试、请求
 * 竞态用自增序号丢弃过期响应）：本 hook 只拼「按 detailId 取详情」这一段本域
 * 形状，不重写取数 / 竞态 / 失败语义。
 */
export function useOne(detailId: string | null) {
  return useCallback<() => Promise<AdminTaskDetail>>(async () => {
    if (!detailId) throw new Error('任务不存在');
    return adminTasksApi.detail(detailId);
  }, [detailId]);
}