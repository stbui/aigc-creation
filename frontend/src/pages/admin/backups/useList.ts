import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminBackupsApi, adminRetentionApi } from './api';
import { BACKUP_FILTER_PREDICATES } from './constants';
import { useAdminResource, useAdminUrlFilterSync } from './hooks';
import type { AdminBackup } from './types';

/**
 * 备份页取数（scheme 名 `useList`）：备份记录 + 统计 + 清理日志。
 *
 * 三个请求本来绑定在同一份「备份现状」上，拆开只会让页面出现「统计有了但列表
 * 还空」的中间态；用 `Promise.all` 一起拉，一起成功或失败。
 *
 * 筛选在客户端做：备份记录量级很小（保留份数个位数到几十），不必多打一次接口。
 * 筛选态与地址栏同源 —— 告警中心的四条备份告警都深链到 `?filter=` 某一类，
 * 「最近一次备份失败」落到失败行、「有备份尚未验证」落到未验证行；初值从地址栏
 * 取，写回用同一个键，否则「深链带着筛选来、页面却显示全部」会被当成深链失效。
 */
export function useList() {
  const [searchParams] = useSearchParams();
  const urlFilter = searchParams.get('filter');

  const [filter, setFilter] = useState<string | undefined>(() => {
    const value = searchParams.get('filter');
    return value && value in BACKUP_FILTER_PREDICATES ? value : undefined;
  });

  /*
   * 已在本页时也要响应地址栏变化：从告警中心点进「备份失败」时可能只换了
   * query（`?filter=failed`），页面不重挂载，筛选态必须跟着 URL 走。
   */
  useEffect(() => {
    const next = urlFilter && urlFilter in BACKUP_FILTER_PREDICATES ? urlFilter : undefined;
    setFilter((prev) => (prev === next ? prev : next));
  }, [urlFilter]);

  const { data, loading, error, reload } = useAdminResource(async () => {
    const [rows, stats, logs] = await Promise.all([
      adminBackupsApi.list(),
      adminBackupsApi.stats(),
      adminRetentionApi.logs(10),
    ]);
    return { rows, stats, logs };
  });

  const rows: AdminBackup[] = data?.rows ?? [];
  const stats = data?.stats ?? null;
  const logs = data?.logs ?? [];

  useAdminUrlFilterSync({ filter });

  const filteredRows = useMemo(() => {
    if (!filter) return rows;
    const predicate = BACKUP_FILTER_PREDICATES[filter];
    return predicate ? rows.filter(predicate) : rows;
  }, [rows, filter]);

  const resetFilter = useCallback(() => setFilter(undefined), []);

  return {
    rows,
    filteredRows,
    stats,
    logs,
    loading,
    error,
    reload,
    filter,
    setFilter,
    resetFilter,
  };
}