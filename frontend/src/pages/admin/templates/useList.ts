import { useAdminResource } from './hooks';
import { adminTemplateCatalogApi } from './api';

/**
 * 模板目录取数（scheme 名 `useList`）。
 *
 * 三级结构（一级分类 → 二级分类 → 模板）在一次 `catalog()` 里整棵取回 —— 目录
 * 是运营维护的小数据集，一次取全比按层分页更符合「一眼看全目录」的心智；选中
 * 态、搜索 / 状态 / 标签筛选是页面级的展示状态，留在页面里（它们与左侧目录的
 * 联动、删除后回落交织，塞进取数 hook 只会让「取数」和「选中」两份真相互相
 * 打架）。
 *
 * 写操作（三级各自的保存 / 复制 / 级联删除）是领域动作，保留在
 * `useTemplateCatalog`，不套 `useCreate` / `useUpdate` / `useDelete`。
 */
export function useList() {
  const { data, loading, error, reload } = useAdminResource(() =>
    adminTemplateCatalogApi.catalog(),
  );

  return {
    data,
    categories: data?.categories ?? [],
    loading,
    error,
    reload,
  };
}