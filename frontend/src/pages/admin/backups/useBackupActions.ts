import { useRef, useState } from 'react';
import { adminBackupsApi } from './api';
import { useToast } from './hooks';
import { formatBytes } from './utils';
import type { AdminBackup } from './types';

interface UseBackupActionsOptions {
  /** 写成功后刷新列表（`useList().reload`） */
  reload: () => Promise<void>;
}

/**
 * 备份的写操作（领域动作，保留领域名、不套 CRUD 名）。
 *
 * 立即备份 / 验证 / 下载 / 删除 / 保留份数清理都是「改备份状态」而非改字段；
 * 删除单份备份按产品要求直接执行、不再弹二次确认（确认弹窗只留给批量不可逆的
 * 「保留份数清理」）。共用一把 `useRef` 互斥锁，写操作不会并发。
 *
 * `run`/`prune` 成功后关确认框；失败保留确认框可重试。
 */
export function useBackupActions({ reload }: UseBackupActionsOptions) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const run = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const rec = await adminBackupsApi.run();
      toast.success(`备份完成: ${rec.filename}`);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const verify = async (row: AdminBackup) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const rec = await adminBackupsApi.verify(row.id);
      if (rec.verified) {
        toast.success(`验证通过 — ${rec.verifyReport ?? ''}`);
      } else {
        toast.error('验证未通过, 详见详情');
      }
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  /** 下载不占互斥锁：它是读操作，不该挡住其它写动作。 */
  const download = async (row: AdminBackup) => {
    try {
      await adminBackupsApi.download(row.id, row.filename);
      toast.success('已开始下载');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  /** 删除单份备份按产品要求直接执行，不再弹窗二次确认 */
  const remove = async (row: AdminBackup) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await adminBackupsApi.remove(row.id);
      toast.success('已删除');
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const prune = async (keepCount: number) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const res = await adminBackupsApi.prune(keepCount);
      toast.success(`已清理 ${res.removed} 份, 释放 ${formatBytes(res.freedBytes)}`);
      await reload();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return { busy, run, verify, download, remove, prune };
}