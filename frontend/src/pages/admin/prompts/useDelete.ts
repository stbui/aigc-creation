import { useState } from 'react';
import { adminPromptsApi } from './api';
import { useToast } from './hooks';
import { promptHeading } from './utils';
import type { WriteRun } from './useWriteLock';
import type { AdminPrompt } from './types';

/**
 * 删除提示词的目标持有（领域动作，不是 CRUD）。
 *
 * 待删目标由本 hook 持有：它是删除流程自己的状态，页面层不该把「设目标 /
 * 清目标」拆给调用方穿参数，确认弹窗与写操作反而可能对不上。删除为物理删除，
 * 没有引用保护，后端仍是最终防线。结果在 `then` 里清目标，由页面 reload。
 */
export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<AdminPrompt | null>(null);

  const requestDelete = (row: AdminPrompt) => setTarget(row);

  const remove = () =>
    target
      ? run(() => adminPromptsApi.remove(target.id), {
          success: `已删除提示词「${promptHeading(target)}」`,
          failure: '删除提示词失败',
          then: () => setTarget(null),
        })
      : Promise.resolve(false);

  const cancel = () => setTarget(null);

  return { target, requestDelete, remove, cancel };
}
