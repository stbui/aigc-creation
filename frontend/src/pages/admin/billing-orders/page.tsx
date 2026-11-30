import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdminPage, ContextBanner, SavedViewBar } from './components';
import { useAdmin, useAdminDetailParam } from './hooks';
import { readAdminActionContext, readAdminDone, withAdminDone } from './utils';
import { BillingStats } from './BillingStats';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { ShowView } from './ShowView';
import { BatchResolveDrawer } from './BatchResolveDrawer';
import { useList } from './useList';
import { useBillingActions } from './useBillingActions';
import { useBillingTableColumns } from './BillingTableColumns';

/**
 * 生成账单（`/admin/billing-orders`）。
 *
 * 一次生成任务对应一条账单，状态 `reserved → running → settled | refunded`，
 * 另有 `uncertain`（结果不明，既不切线也不退款，等人工核对）。
 *
 * 人工核对只做两件事：`settle`（按现有用量结算）与 `refund`（全额退回）。
 * 金额口径完全由 `BillingService.resolve` 决定，本页不重算任何金额 ——
 * 「后台自己改库、假装退过钱」是最不能出现的一种错。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，核对写操作在 `useBillingActions`，列定义在
 * `BillingTableColumns`；筛选条 / 列表 / 详情 / 批量抽屉各自成板块视图，
 * 本文件只做编排。
 */
export function AdminBillingOrdersPage() {
  const { can } = useAdmin();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const actionContext = readAdminActionContext(searchParams);
  const done = readAdminDone(searchParams);
  const resolvable = can('billing_order.resolve');

  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const list = useList({ onQueryChange: clearSelection });
  const [detailId, setDetailId] = useAdminDetailParam();

  const returnToSource = useCallback(
    (doneKey: string) => {
      if (actionContext.returnTo) navigate(withAdminDone(actionContext.returnTo, doneKey));
    },
    [actionContext.returnTo, navigate],
  );

  const actions = useBillingActions({
    detailId,
    setDetailId,
    rows: list.rows,
    reload: list.reload,
    selected,
    setSelected,
    intent: actionContext.intent,
    onReturnToSource: returnToSource,
  });

  const columns = useBillingTableColumns({ onOpenDetail: actions.openDetail });

  const fromLabel = actionContext.from?.startsWith('task:')
    ? `任务 ${actionContext.from.slice('task:'.length)}`
    : actionContext.from === 'workbench'
      ? '工作台待办'
      : actionContext.from ?? '';

  return (
    <AdminPage
      title="生成账单"
      description="一次任务一条账单。人工核对只做结算或全额退款，金额口径完全由计费服务决定。"
    >
      {(actionContext.from || done) && (
        <ContextBanner
          title={
            done
              ? done === 'billing_refunded'
                ? '账单已退款'
                : '账单已结算'
              : `来自${fromLabel}`
          }
          detail={done ? undefined : '核对结果不明账单：先看任务链路，再决定结算或退款'}
          returnTo={actionContext.returnTo}
        />
      )}

      <BillingStats counts={list.statusCounts} />

      <FiltersView
        status={list.status}
        onStatusChange={list.setStatus}
        billingMode={list.billingMode}
        onBillingModeChange={list.setBillingMode}
        model={list.model}
        onModelChange={list.setModel}
        userEmail={list.userEmail}
        onUserEmailChange={list.setUserEmail}
        taskId={list.taskId}
        onTaskIdChange={list.setTaskId}
        from={list.from}
        to={list.to}
        onRangeChange={list.setRange}
        appliedChips={list.appliedChips}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
      />

      <SavedViewBar
        pageKey="billing-orders"
        appliedFilters={list.appliedFilters}
        draftFilters={list.draftFilters}
        onApplyDraft={list.applyFilters}
        onApply={list.applyView}
      />

      <ListView
        rows={list.rows}
        columns={columns}
        loading={list.loading}
        error={list.error}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
        selected={selected}
        busy={actions.batchBusy || actions.resolving}
        selectable={resolvable}
        onSelectedChange={setSelected}
        onBatchResolve={actions.openBatch}
        onRetry={() => void list.reload()}
        onPageChange={(page, pageSize) => {
          clearSelection();
          list.setPage(page, pageSize);
        }}
      />

      <BatchResolveDrawer
        open={actions.batchOpen}
        count={selected.length}
        action={actions.action}
        onActionChange={actions.setAction}
        reason={actions.batchReason}
        onReasonChange={actions.setBatchReason}
        busy={actions.batchBusy}
        results={actions.batchResults}
        onClose={actions.closeBatch}
        onConfirm={() => void actions.runBatchResolve()}
      />

      <ShowView
        detailId={detailId}
        resolvable={resolvable}
        action={actions.action}
        onActionChange={actions.setAction}
        reason={actions.reason}
        onReasonChange={actions.setReason}
        resolving={actions.resolving}
        onClose={actions.closeDetail}
        onResolve={actions.runResolve}
      />
    </AdminPage>
  );
}
