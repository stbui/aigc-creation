import { useState } from 'react';

import { useToast } from '../providers/ToastProvider';
import type { WriteRun } from './useWriteLock';

export interface DeleteTargetOptions<T> {
  /** 预检：返回拦截原因则不进确认框；通过返回 `null` / `undefined`。 */
  guard?: (row: T) => string | null | undefined;
  /** 真正删除（通常是 `api.remove`）。 */
  remove: (target: T) => Promise<unknown>;
  /** 成功文案；保留领域话术，由调用方给。 */
  success: (target: T) => string;
  /** 失败兜底文案；接口带回的 message 优先。 */
  failure: string;
}

/**
 * 「点删除 → 预检 → 确认框 → 写锁执行 → 清目标」的共同骨架。
 *
 * 各域原本各写一份相同的目标状态与收尾，差异只在预检话术、接口与成功文案。
 * 待删目标由本 hook 持有：它是删除流程自己的状态，放到页面层就要把「设目标 /
 * 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。
 *
 * 预检只负责让运营不必点进注定失败的确认框，后端仍是最终防线。写操作走注入
 * 的 {@link WriteRun}，与同页其它写路径共用一把互斥锁。
 */
export function useDeleteTarget<T>(run: WriteRun, options: DeleteTargetOptions<T>) {
  const toast = useToast();
  const [target, setTarget] = useState<T | null>(null);

  const cancel = () => setTarget(null);

  const requestDelete = (row: T) => {
    const blocked = options.guard?.(row);
    if (blocked) {
      toast.error(blocked);
      return;
    }
    setTarget(row);
  };

  const remove = () =>
    target
      ? run(() => options.remove(target), {
          success: options.success(target),
          failure: options.failure,
          then: cancel,
        })
      : Promise.resolve(false);

  return { target, requestDelete, remove, cancel };
}
