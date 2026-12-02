import { adminProjectsApi } from './api';
import type { WriteRun } from './useWriteLock';

export function useCreate(run: WriteRun) {
  const create = (body: { name: string; ownerId: string }) =>
    run(() => adminProjectsApi.create(body), {
      success: `已创建项目「${body.name}」`,
      failure: '创建项目失败',
    });
  return { create };
}
