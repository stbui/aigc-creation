import { marketingApi } from './api';
import type { WriteRun } from './useWriteLock';
import type { AdminCampaign } from './types';

/**
 * 启停活动（领域状态机动作，不套 CRUD 名）。
 *
 * 后端 active → 下线，其余 draft/ended/off → 上线；启停可随时再切回，按产品
 * 要求直接执行，不再弹窗确认。成功后由调用方（`then`）reload。
 */
export function useCampaignStatus(run: WriteRun) {
  const toggle = (row: AdminCampaign) =>
    run(() => marketingApi.toggleCampaign(row.id), {
      success: row.status === 'active' ? '活动已下线' : '活动已上线',
      failure: '切换活动状态失败',
    });
  return { toggle };
}
