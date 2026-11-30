import { useAdminResource } from './hooks';
import { adminRetentionApi } from './api';
import type { AdminCleanupLog, AdminRetentionTarget } from './types';

/**
 * 保留期清理取数（scheme 名 `useList`）：清理目标 + 清理日志两路资源。
 *
 * 两个请求走同一次资源加载：目标表与清理日志缺一条就没法解释「这次会删掉什么」，
 * 分开加载会出现「目标已刷新、日志还是旧的」的错位读数。用 `Promise.all` 一次取回。
 *
 * 这是配置页而非单表列表：目标表每行可编辑保留天数、日志表只读。方案的
 * `ListView` / `FiltersView` 是给「筛选 + 只读列表」用的，这里的可编辑表格与
 * 清理动作是领域形状，故不套 scheme 视图名，只把取数收敛到 `useList`。
 */
export function useList() {
  const { data, loading, error, reload } = useAdminResource(
    () => Promise.all([adminRetentionApi.targets(), adminRetentionApi.logs(50)]),
    [],
  );

  const targets: AdminRetentionTarget[] = data?.[0] ?? [];
  const logs: AdminCleanupLog[] = data?.[1] ?? [];

  return { data, targets, logs, loading, error, reload };
}