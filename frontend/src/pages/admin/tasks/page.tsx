import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPage } from './components';
import { ContextBanner, Notice, SavedViewBar } from './components';
import { readAdminDone } from './utils';
import { useAdmin, useAdminDetailParam, useSelectionPrune } from './hooks';
import { TaskActionDialogs } from './TaskActionDialogs';
import { ShowView } from './ShowView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useTaskActions } from './useTaskActions';
import { useList } from './useList';
import { useTaskTableColumns } from './TaskTableColumns';

/**
 * 生成任务标签页：生命周期、筛选、表格工具栏与写操作分别由独立模块承载。
 *
 * 批量动作不按状态预筛勾选，后端逐条返回结果，避免前端静默丢行。
 */
function GenerationTasksTab() {
  const { can } = useAdmin();
  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const filters = useList({ onQueryChange: clearSelection });
  const [detailId, setDetailId] = useAdminDetailParam();
  const closeDetail = useCallback(() => setDetailId(null), [setDetailId]);
  const openDetail = useCallback((id: string) => setDetailId(id), [setDetailId]);

  const actions = useTaskActions({
    reload: filters.reload,
    onDeleted: closeDetail,
    selected,
    onSelectionChange: setSelected,
  });

  const columns = useTaskTableColumns({
    can,
    onOpenDetail: openDetail,
    onAction: actions.openConfirm,
  });

  const [searchParams] = useSearchParams();
  const done = readAdminDone(searchParams);
  const list = filters.data?.result;
  /* 换筛选与翻页都会清空勾选；再按当前页裁剪一次，兜住页大小与排序变化 */
  const visibleTaskIds = useMemo(() => (list?.items ?? []).map((row) => row.id), [list]);
  useSelectionPrune(setSelected, visibleTaskIds);
  const liveCongestion = filters.data?.congestion;
  const overloaded = (liveCongestion?.running ?? 0) > (liveCongestion?.runningThreshold ?? 50);

  return (
    <>
      {(done === 'billing_settled' || done === 'billing_refunded') && (
        <ContextBanner
          title={done === 'billing_refunded' ? '关联账单已退款' : '关联账单已结算'}
          detail="账单终态已更新；如需重试，请重新发起并确认扣费影响。"
        />
      )}

      {/* 超阈值只在真的超了才出现：常亮的阈值提示会变成装饰。 */}
      {overloaded && (
        <Notice
          tone="warn"
          title={`执行中 ${liveCongestion?.running} 已超阈值 ${liveCongestion?.runningThreshold}`}
        >
          通道可能跟不上提交速度，先看概览页的线路状态与冷却通道。
        </Notice>
      )}

      <FiltersView
        status={filters.status}
        onStatusChange={filters.setStatus}
        capability={filters.capability}
        onCapabilityChange={filters.setCapability}
        owner={filters.owner}
        onOwnerChange={filters.setOwner}
        project={filters.project}
        onProjectChange={filters.setProject}
        errorCode={filters.errorCode}
        onErrorCodeChange={filters.setErrorCode}
        from={filters.from}
        to={filters.to}
        onRangeChange={filters.setRange}
        capabilityOptions={filters.capOptions}
        appliedChips={filters.appliedChips}
        onApply={filters.applyFilters}
        onReset={filters.resetFilters}
      />

      <SavedViewBar
        pageKey="tasks"
        className="mb-2"
        appliedFilters={filters.appliedFilters}
        draftFilters={filters.draftFilters}
        onApplyDraft={filters.applyFilters}
        onApply={filters.applyView}
        viewCounts={{
          'task-failed-24h': filters.data?.congestion.failedLastHour,
          'task-running': filters.data?.congestion.running,
          'task-uncertain': filters.data?.failureGroups.find((group) => group.errorCode === '42206')
            ?.count,
        }}
      />

      <ListView
        data={filters.data}
        columns={columns}
        loading={filters.loading}
        error={filters.error}
        hasFilter={filters.hasFilter}
        sort={filters.sort}
        selected={selected}
        busy={actions.busy}
        canRetry={can('task.retry')}
        canCancel={can('task.cancel')}
        canDelete={can('task.delete')}
        onSelectedChange={setSelected}
        onBatchAction={actions.openBatch}
        onSortChange={(sort) => filters.setQuery({ sort: sort ?? 'createdAt:desc' }, false)}
        onRetry={filters.reload}
        onResetFilters={filters.resetFilters}
        onOpenDetail={openDetail}
        onPageChange={(page, pageSize) => {
          clearSelection();
          filters.setPage(page, pageSize);
        }}
      />

      <ShowView
        detailId={detailId}
        rows={list?.items ?? []}
        canRetry={can('task.retry')}
        canCancel={can('task.cancel')}
        canDelete={can('task.delete')}
        canReadModelCalls={can('model.call_read')}
        canReadBilling={can('billing_order.read')}
        canReadChannels={can('channel.read')}
        onClose={closeDetail}
        onAction={actions.openConfirm}
      />

      <TaskActionDialogs
        confirm={actions.confirm}
        batchKind={actions.batchKind}
        selectedCount={selected.length}
        busy={actions.busy}
        onCloseConfirm={actions.closeConfirm}
        onCloseBatch={actions.closeBatch}
        onConfirm={actions.runConfirm}
        onRunBatch={actions.runBatch}
      />
    </>
  );
}

/**
 * 任务监控 (admin-prd.md B-28~B-33)。
 *
 * 只展示异步 `GenerationTask` 的生命周期。图片转提示词等同步文字调用只写
 * `ApiCallLog`，不创建任务，统一在「调用记录」页按来源 / 操作筛选查看，
 * 不在此伪装成任务行。
 */
export function AdminTasksPage() {
  return (
    <AdminPage
      title="任务监控"
      description="查看生成任务状态，处理失败、积压和结果不明任务。"
      hideHeader
    >
      <GenerationTasksTab />
    </AdminPage>
  );
}
