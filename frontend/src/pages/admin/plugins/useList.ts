import { useAdminResource } from './hooks';
import { adminPluginsApi, adminProviderCatalogApi } from './api';
import type { PluginListResult, ProviderCatalogView } from './types';

/**
 * 插件页取数（scheme 名 `useList`）：插件清单 + 服务商目录两路资源。
 *
 * 两路都用 `useAdminResource` 整表拉取 —— 插件是运维维护的小集合，一次取全
 * 比服务端分页更符合「一眼看全装了哪些、哪些协议在生效」的心智；服务商目录
 * 同理，且它只在配置了 `MODEL_PROVIDER_CATALOG_URL` 时才有内容，未配置时
 * 由页面按 `configured` 展示空态与原因，不伪造假目录。
 *
 * `reload` 是插件清单的刷新；服务商目录的刷新由调用方拿 `catalog.reload` 自行
 * 触发（安装 / 卸载插件后两路都要刷，顺序由 `usePluginActions` 编排）。
 */
export function useList() {
  const plugins = useAdminResource<PluginListResult>(() => adminPluginsApi.list());
  const catalog = useAdminResource<ProviderCatalogView>(() => adminProviderCatalogApi.list());

  const items = plugins.data?.items ?? [];
  const summary = plugins.data?.summary;
  /** 当前环境不可用的插件数（清单已入库但本环境不执行其贡献） */
  const unavailableCount = items.filter((item) => !item.availability?.available).length;

  return {
    items,
    summary,
    unavailableCount,
    loading: plugins.loading,
    error: plugins.error,
    reload: plugins.reload,
    catalog,
    catalogItems: catalog.data?.items ?? [],
  };
}