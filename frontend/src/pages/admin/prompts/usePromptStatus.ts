import { adminPromptsApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminPrompt } from './types';

/**
 * 启停提示词（领域状态机动作，不套 CRUD 名）。
 *
 * 启停可随时再切回，按产品要求直接执行，不再弹窗确认。成功后由调用方
 * （`then`）reload。
 */
export function usePromptStatus(run: WriteRun) {
  const toggle = (row: AdminPrompt) =>
    run(() => adminPromptsApi.update(row.id, { enabled: !row.enabled }), {
      success: row.enabled ? '已停用' : '已启用',
      failure: '切换提示词状态失败',
    });
  return { toggle };
}
