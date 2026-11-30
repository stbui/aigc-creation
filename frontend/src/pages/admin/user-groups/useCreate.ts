import { adminUserGroupsApi } from './api';
import type { WriteRun } from './useWriteLock';

/**
 * 新建分组：校验在 `buildGroupPayload`（表单 hook）里已完成，这里只发请求。
 * 保存后目录快照与报价缓存同时失效 —— 调用方（`then`）负责 reload。
 */
export function useCreate(run: WriteRun) {
  const create = (body: Record<string, unknown>) =>
    run(() => adminUserGroupsApi.create(body), {
      success: '分组已创建',
      failure: '创建分组失败',
    });
  return { create };
}
