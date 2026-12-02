import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { UpsertCampaignPayload } from './types';

/**
 * 新建活动：校验在 `buildCampaignPayload`（表单 hook）里已完成，这里只发请求。
 * 成功后由调用方（`then`）关抽屉并 reload。
 */
export function useCreate(run: WriteRun) {
  const create = (payload: UpsertCampaignPayload) =>
    run(() => marketingApi.createCampaign(payload), {
      success: '活动已创建',
      failure: '创建活动失败',
    });
  return { create };
}
