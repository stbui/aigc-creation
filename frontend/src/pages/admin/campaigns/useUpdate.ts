import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminCampaign, UpsertCampaignPayload } from './types';

/**
 * 编辑活动：成功后由调用方（`then`）关抽屉并 reload。
 */
export function useUpdate(run: WriteRun) {
  const update = (id: string, payload: UpsertCampaignPayload) =>
    run(() => marketingApi.updateCampaign(id, payload), {
      success: '已保存',
      failure: '保存活动失败',
    });
  return { update };
}
