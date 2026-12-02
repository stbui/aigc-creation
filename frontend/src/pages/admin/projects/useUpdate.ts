import { adminAssetsApi } from './api';
import type { WriteRun } from './useWriteLock';

export function useUpdate(run: WriteRun) {
  const update = (id: string, name: string) =>
    run(() => adminAssetsApi.updateProject(id, name), {
      success: '项目名称已更新',
      failure: '保存项目失败',
    });
  return { update };
}
