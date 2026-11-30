import { adminPromptsApi } from './api';
import type { WriteRun } from './useWriteLock';

/**
 * 编辑提示词：成功后由调用方（`then`）关抽屉并 reload。
 */
export function useUpdate(run: WriteRun) {
  const update = (id: string, body: Parameters<typeof adminPromptsApi.update>[1]) =>
    run(() => adminPromptsApi.update(id, body), {
      success: '提示词已保存',
      failure: '保存提示词失败',
    });
  return { update };
}
