import { useDeleteTarget } from './hooks';
import { adminPromptsApi } from './api';
import { promptHeading } from './utils';
import type { AdminPrompt } from './types';
import type { WriteRun } from './useWriteLock';

/** 删除提示词（物理删除，无引用保护；后端仍是最终防线）。 */
export function useDelete(run: WriteRun) {
  return useDeleteTarget<AdminPrompt>(run, {
    remove: (prompt) => adminPromptsApi.remove(prompt.id),
    success: (prompt) => `已删除提示词「${promptHeading(prompt)}」`,
    failure: '删除提示词失败',
  });
}
