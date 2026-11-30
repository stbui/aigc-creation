import { AdminPage } from './components';
import { FiltersView } from './FiltersView';
import { useAdminDetailParam } from './hooks';
import { ListView } from './ListView';
import { ShowView } from './ShowView';
import { useList } from './useList';

/**
 * 上游调用记录（`/admin/model-calls`，数据源 `/admin/api-logs`）。
 *
 * 一条记录 = 一次真实的上游 HTTP 调用，包括后台连通性测试（`billable=false`）。
 * 与「生成账单」的区别：账单按任务聚合（一次任务可能包含创建 + 多次轮询），
 * 调用记录逐次留痕，排查「到底哪个请求失败了、返回了什么」看这里。
 *
 * 旧的 `ModelCallLog` 视图随 `src/providers/**` 在 P6 删除；本页已切到
 * `ApiCallLog`，两条链路不能共用同一路径。
 *
 * ## 模块划分
 *
 * 只读页：没有增删改，只有筛选 / 列表 / 详情三个板块。查询生命周期与 URL 同步
 * 在 `useList`，详情取数在 `useOne`（经 `ShowView` 的 AdminDrawer 执行），
 * 三者互不知道对方的 state。
 */
export function AdminModelCallsPage() {
  const list = useList();
  const [detailId, setDetailId] = useAdminDetailParam();

  return (
    <AdminPage
      title="调用记录"
      description="逐次留痕的上游 HTTP 调用，含后台连通性测试（不计费）。排查「哪个请求失败、返回了什么」看这里。"
    >
      <FiltersView
        draft={list.draft}
        onChange={list.patchDraft}
        appliedChips={list.appliedChips}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
      />

      <ListView
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        hasFilter={list.hasFilter}
        pagination={list.pagination}
        onRefresh={list.reload}
        onOpenDetail={setDetailId}
        onResetFilters={list.resetFilters}
      />

      <ShowView detailId={detailId} onClose={() => setDetailId(null)} />
    </AdminPage>
  );
}
