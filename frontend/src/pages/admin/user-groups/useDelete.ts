import { useState } from 'react';
import { adminUserGroupsApi } from './api';
import { useToast } from './hooks';
import type { WriteRun } from './useWriteLock';
import type { UserGroupView } from './types';

/**
 * 删除分组的目标持有（领域动作，不是 CRUD）。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，页面层不该把「设目标 /
 * 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。删除为软删除；
 * 会员套餐若仍映射到该编码，需要先改套餐 —— 校验在后端，前端只把话说清。
 */
export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<UserGroupView | null>(null);

  const requestDelete = (row: UserGroupView) => setTarget(row);

  const remove = () =>
    target
      ? run(() => adminUserGroupsApi.remove(target.id), {
          success: `已删除分组「${target.name}」`,
          failure: '删除分组失败',
          then: () => setTarget(null),
        })
      : Promise.resolve(false);

  const cancel = () => setTarget(null);

  return { target, requestDelete, remove, cancel };
}
