import { adminPromptsApi } from './api';
import type { WriteRun } from './useWriteLock';

/**
 * 新建提示词：校验在 `buildPromptPayload`（表单 hook）里已完成，这里只发请求。
 * 成功后由调用方（`then`）关抽屉并 reload。
 */
export function useCreate(run: WriteRun) {
  const create = (body: Parameters<typeof adminPromptsApi.create>[0]) =>
    run(() => adminPromptsApi.create(body), {
      success: '提示词已创建',
      failure: '创建提示词失败',
    });
  return { create };
}
