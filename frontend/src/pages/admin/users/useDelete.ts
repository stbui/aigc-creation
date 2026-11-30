import { useState } from 'react';
import { useToast } from './hooks';
import { adminUsersApi } from './api';
import type { DeleteUserTarget } from './types';

interface UseDeleteOptions {
  /** 删除单条用户（软注销）。成功后刷新列表并让详情抽屉重取。 */
  onDeleted: () => void;
  /** 注入的写操作执行器：与状态/角色/批量共用同一把互斥锁，跨动作也不并发落库。 */
  run: (task: () => Promise<void>, fallbackMessage: string) => Promise<void>;
  /** 写成功后刷新列表，并让打开的详情抽屉重取快照。 */
  refresh: () => void;
}

/**
 * 单条用户删除（scheme 名 `useDelete`）。
 *
 * 删除是「改状态」而非改字段：软注销 + 资金记录匿名保留，所以确认弹框与目标
 * 状态由本 hook 持有。执行器（互斥锁）由 `useUserActions` 注入 —— 删除与启停 /
 * 改角色共享同一把锁，连点或跨动作不会并发落库。`openDelete` 既能接列表行的删除，
 * 也能接详情抽屉的删除入口（只有 id/email 也能驱动同一确认框）。
 */
export function useDelete({ onDeleted, run, refresh }: UseDeleteOptions) {
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<DeleteUserTarget | null>(null);

  const openDelete = (target: DeleteUserTarget) => setDeleteTarget(target);
  const closeDelete = () => setDeleteTarget(null);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await run(async () => {
      await adminUsersApi.remove(deleteTarget.id, false);
      setDeleteTarget(null);
      onDeleted();
      refresh();
      toast.success('用户已注销，资金记录已匿名保留');
    }, '删除失败');
  };

  return {
    deleteTarget,
    openDelete,
    closeDelete,
    confirmDelete,
  };
}
