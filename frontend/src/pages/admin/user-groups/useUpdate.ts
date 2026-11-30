import { adminUserGroupsApi } from './api';
import type { WriteRun } from './useWriteLock';

/**
 * 编辑分组：保存后目录快照与报价缓存同时失效。成功后由调用方（`then`）reload。
 */
export function useUpdate(run: WriteRun) {
  const update = (id: string, body: Record<string, unknown>) =>
    run(() => adminUserGroupsApi.update(id, body), {
      success: '分组已保存；目录快照与报价缓存已同时失效',
      failure: '保存分组失败',
    });
  return { update };
}
