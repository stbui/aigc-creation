import { adminAssetsApi, adminStorageApi } from './api';
import { useAdminResource } from './hooks';
import type { StorageOverview } from './types';

/**
 * 存储页取数（scheme 名 `useList`）：后端状态 + 容量统计并行拉取。
 *
 * 这是配置页而非取数列表：后端卡片可编辑配置、可探测、可切换默认，
 * `ListView` / `FiltersView` 是给「筛选 + 只读列表」用的，这里的卡片与切换动作
 * 是领域形状，故不套 scheme 视图名，只把取数收敛到 `useList`，写操作留在
 * `useStorageActions`（探测 / 切换 / 保存是领域动作）。
 *
 * 容量统计复用素材域 `GET /admin/assets/stats`（后台唯一的容量事实源），
 * 不在存储域另写一份聚合 —— 两处 groupBy 迟早和素材管理页的数字对不上。
 *
 * 存储页只要求 setting.read；没有 asset.read 时不发统计请求，避免整页 403。
 * 权限由页面从 `useAdmin()` 传入，取数 hook 自身不再重复读 context。
 */
export function useList(canReadAssets: boolean) {
  const { data, loading, error, reload } = useAdminResource<StorageOverview>(async () => {
    const [status, stats] = await Promise.all([
      adminStorageApi.status(),
      canReadAssets ? adminAssetsApi.stats() : Promise.resolve(null),
    ]);
    return { status, stats };
  });

  return { data, loading, error, reload };
}
