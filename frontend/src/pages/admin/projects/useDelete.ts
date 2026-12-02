import { useState } from 'react';
import { adminAssetsApi } from './api';
import { useToast } from './hooks';
import type { AdminProject } from './types';
import type { WriteRun } from './useWriteLock';

export function useDelete(run: WriteRun) {
  const toast = useToast();
  const [target, setTarget] = useState<AdminProject | null>(null);
  const requestDelete = (project: AdminProject) => setTarget(project);
  const cancel = () => setTarget(null);
  const remove = (moveAssetsTo?: string) =>
    target
      ? run(() => adminAssetsApi.removeProject(target.id, moveAssetsTo), {
          success: '项目已删除',
          failure: '删除项目失败',
          then: cancel,
        })
      : Promise.resolve(false);
  return { target, requestDelete, cancel, remove, toast };
}
