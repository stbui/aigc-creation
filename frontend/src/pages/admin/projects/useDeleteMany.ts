import { useState } from 'react';
import { adminProjectsApi } from './api';
import type { WriteRun } from './useWriteLock';

export function useDeleteMany(run: WriteRun, onDeleted?: () => void) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const requestDeleteMany = () => {
    if (selected.length > 0) setConfirmOpen(true);
  };
  const cancel = () => setConfirmOpen(false);
  const removeMany = () =>
    run(() => adminProjectsApi.batchDelete(selected), {
      success: `已提交 ${selected.length} 个项目的批量删除`,
      failure: '批量删除项目失败',
      then: () => {
        setSelected([]);
        setConfirmOpen(false);
        onDeleted?.();
      },
    });

  return { selected, setSelected, confirmOpen, requestDeleteMany, cancel, removeMany };
}
