import { useEffect, useRef, useState } from 'react';
import { adminRetentionApi } from './api';
import { useToast } from './hooks';
import type { AdminRetentionTarget } from './types';

interface UseRetentionActionsOptions {
  /** 清理目标（`useList().targets`） */
  targets: AdminRetentionTarget[];
  /** 原始数据，用于把保留天数草稿初始化到接口值（`useList().data`） */
  data: ReturnType<typeof import('./useList').useList>['data'];
  /** 写成功后静默刷新（`useList().reload`） */
  reload: (opts?: { silent?: boolean }) => Promise<void>;
}

/**
 * 保留期清理的领域动作（不套 CRUD 名）。
 *
 * 保留天数草稿按行持有：改一行只影响本行，点「清理」时才连同天数一起提交。
 * 清理前先 `preview` 出「这次会删掉多少」，把影响面摊开再确认 —— 只显示「当前
 * 12,345 条」时，运营不知道把 180 天改成 7 天会删掉多少。
 *
 * `runCleanup` 成功后静默刷新、关确认框；失败保留确认框可重试。共用一把 `useRef`
 * 互斥锁，清理与预览不会并发。
 */
export function useRetentionActions({ targets, data, reload }: UseRetentionActionsOptions) {
  const toast = useToast();
  const [days, setDays] = useState<Record<string, number>>({});
  const [daysBase, setDaysBase] = useState<Record<string, number>>({});
  const [pending, setPending] = useState<AdminRetentionTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewingTable, setPreviewingTable] = useState<string | null>(null);
  const lock = useRef(false);

  /*
   * 草稿依赖 data 而不是 targets: targets 是 `data?.[0] ?? []`, 每次渲染都是新数组,
   * 拿它当依赖会 setDays → 重渲染 → setDays 无限循环。
   */
  useEffect(() => {
    if (!data) return;
    const next = Object.fromEntries(data[0].map((x) => [x.table, x.retentionDays]));
    setDays(next);
    setDaysBase(next);
  }, [data]);

  const dirtyCount = targets.filter(
    (t) => (days[t.table] ?? t.retentionDays) !== (daysBase[t.table] ?? t.retentionDays),
  ).length;

  const setDaysFor = (table: string, value: number) =>
    setDays((d) => ({ ...d, [table]: value }));

  /** 放弃所有未提交的天数改动，回到接口值 */
  const discardChanges = () => setDays({ ...daysBase });

  const openCleanup = async (t: AdminRetentionTarget) => {
    const keep = days[t.table] ?? t.retentionDays;
    if (!Number.isInteger(keep) || keep < 7 || keep > 3650) {
      toast.warning('保留天数必须是 7–3650 之间的整数');
      return;
    }
    setPreviewingTable(t.table);
    try {
      const preview = await adminRetentionApi.preview(t.table, keep);
      setPending(preview);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '读取清理影响范围失败');
    } finally {
      setPreviewingTable(null);
    }
  };

  const closeCleanup = () => setPending(null);

  const runCleanup = async () => {
    if (!pending || lock.current) return;
    const keep = days[pending.table] ?? pending.retentionDays;
    lock.current = true;
    setBusy(true);
    try {
      const r = await adminRetentionApi.cleanup(pending.table, keep);
      toast.success(`已清理 ${r.deleted} 条（保留 ${keep} 天）`);
      setPending(null);
      void reload({ silent: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '清理失败');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return {
    days,
    setDaysFor,
    dirtyCount,
    discardChanges,
    pending,
    busy,
    previewingTable,
    openCleanup,
    closeCleanup,
    runCleanup,
  };
}