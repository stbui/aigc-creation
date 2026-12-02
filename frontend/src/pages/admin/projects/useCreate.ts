import { adminAssetsApi } from './api';
import type { WriteRun } from './useWriteLock';

export function useCreate(run: WriteRun) {
  const create = (body: { name: string; ownerId: string }) =>
    run(() => adminAssetsApi.createProject(body), {
      success: `已创建项目「${body.name}」`,
      failure: '创建项目失败',
    });
  return { create };
}
