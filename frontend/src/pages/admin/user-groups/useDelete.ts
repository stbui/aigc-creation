import { useDeleteTarget } from './hooks';
import { adminUserGroupsApi } from './api';
import type { UserGroupView } from './types';
import type { WriteRun } from './useWriteLock';

/** 删除分组（软删除）；会员套餐仍映射到该编码时后端会拒绝。 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<UserGroupView>(run, {
    remove: (group) => adminUserGroupsApi.remove(group.id),
    success: (group) => `已删除分组「${group.name}」`,
    failure: '删除分组失败',
  });
}
