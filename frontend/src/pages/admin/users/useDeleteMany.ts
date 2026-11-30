import { useState } from 'react';
import { useToast } from './hooks';
import { adminUsersApi } from './api';
import { BATCH_DELETE_CONFIRM } from './components';
import type { AdminUserRow } from './types';

interface UseDeleteManyOptions {
  /** 批量注销成功后：清空勾选并关掉可能正打开的详情抽屉。 */
  onBatchDeleted: () => void;
  /** 注入的写操作执行器：与单删 / 启停共用同一把互斥锁。 */
  run: (task: () => Promise<void>, fallbackMessage: string) => Promise<void>;
  /** 写成功后刷新列表，并让打开的详情抽屉重取快照。 */
  refresh: () => void;
}

/**
 * 批量删除多条用户（scheme 名 `useDeleteMany`）。
 *
 * 与单删（`useDelete`）按条数分两个 hook：单条走 `useDelete`，勾选批量走这里。
 * 确认弹框只负责摊开影响面、收集意图，不再要求键入确认词；真正的拦截在服务端
 * （确认词、权限、上限 20 条、逐条规则）。后端逐条返回结果，这里按成功 / 失败数
 * 回显，不吞失败明细 —— 失败项保留勾选，修完可直接重试。
 */
export function useDeleteMany({ onBatchDeleted, run, refresh }: UseDeleteManyOptions) {
  const toast = useToast();
  const [batchDeleteTarget, setBatchDeleteTarget] = useState<AdminUserRow[] | null>(null);

  const openBatchDelete = (rows: AdminUserRow[]) => {
    if (rows.length === 0) return;
    setBatchDeleteTarget(rows);
  };
  const closeBatchDelete = () => setBatchDeleteTarget(null);

  const confirmBatchDelete = async () => {
    if (!batchDeleteTarget || batchDeleteTarget.length === 0) return;
    const ids = batchDeleteTarget.map((row) => row.id);
    await run(async () => {
      const summary = await adminUsersApi.batch(ids, 'delete', BATCH_DELETE_CONFIRM);
      setBatchDeleteTarget(null);
      onBatchDeleted();
      refresh();
      if (summary.failed > 0) {
        const first = summary.results.find((item) => !item.ok)?.message;
        toast.error(
          `批量注销完成：成功 ${summary.succeeded} 个，失败 ${summary.failed} 个${first ? `（${first}）` : ''}`,
        );
      } else {
        toast.success(`已注销 ${summary.succeeded} 个账号，资金记录已匿名保留`);
      }
    }, '批量注销失败');
  };

  return {
    batchDeleteTarget,
    openBatchDelete,
    closeBatchDelete,
    confirmBatchDelete,
  };
};
