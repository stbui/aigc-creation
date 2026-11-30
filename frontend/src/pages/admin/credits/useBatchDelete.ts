import { useCallback, useState } from 'react';
import { BATCH_DELETE_LIMIT } from './components';
import type { AdminCreditRow } from './types';

/**
 * 批量删除 / 清除账户的目标持有（状态机动作，不是积分记录的 CRUD）。
 *
 * 删的是**用户**，不是积分记录 —— 积分只能通过扣减流水调整（余额必须恒等于
 * Σ 批次剩余）。正常视图删除 = 软注销（清空作品 / 任务 / 素材 / 积分批次，
 * 资金记录匿名保留）；已注销视图删除 = 物理清除。两种共用 `POST
 * /admin/users/batch` 的 `action`，只是 `delete` / `purge` 与话术不同，由
 * page 层的 `useWriteLock.run` 执行，本 hook 只持有「待删哪些」。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，页面层不该把「设目标 /
 * 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。超过
 * `BATCH_DELETE_LIMIT` 的提交在视图层（BatchBar）已拦下，本 hook 不重复校验；
 * 后端仍是最终防线。结果逐条回显：失败条目保留原因，便于原样重试。
 */
export function useBatchDelete() {
  const [targets, setTargets] = useState<AdminCreditRow[] | null>(null);

  /** 通过上限才记为目标；超限时在调用方已给提示，这里不重复。 */
  const requestDelete = useCallback((rows: AdminCreditRow[], selectedCount: number) => {
    if (selectedCount > BATCH_DELETE_LIMIT) return;
    setTargets(rows);
  }, []);

  const cancel = useCallback(() => setTargets(null), []);

  return { targets, requestDelete, cancel };
}
