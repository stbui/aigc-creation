import { AdminPage, ConfirmDialog, Panel, RefreshButton, SavedViewBar, StaleError } from './components';
import { useAdmin } from './hooks';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { ShowView } from './ShowView';
import { TicketTransferDialog } from './TicketTransferDialog';
import { useList } from './useList';
import { useTicketActions } from './useTicketActions';

/**
 * 工单处理中心。
 *
 * ## 为什么详情用抽屉而不是独立页
 *
 * 客服的动线是「扫列表 → 处理 → 回列表继续下一篇」。独立详情页每次都要
 * 返回并重新定位列表位置；抽屉关掉就回到原来的筛选与页码，一天处理几十单
 * 时这是最大的一处省力。
 *
 * ## 为什么财务动作不在这里
 *
 * 详情里能看到关联订单与素材，但**只能看**。退款、补发积分必须回订单模块 ——
 * 那里有退款时间窗、可退上限、积分回收一整套规则。在工单里再放一个
 * 「顺手退个款」的按钮，两套规则迟早不一致，而差额只有在对账时才会暴露。
 *
 * ## 状态机由后端裁决
 *
 * 前端只按同一份流转表决定**显示哪些按钮**，真正的合法性校验在后端
 * (`TicketsService.TRANSITIONS`)。前端漏判只会看到一个 400 提示，不会写坏数据。
 *
 * ## 模块划分
 *
 * 筛选 / URL 同步在 `useList`，详情与写操作在 `useTicketActions`；
 * 本文件只做编排与布局。状态机动作（领取 / 流转 / 指派 / 回复 / 删除）是领域
 * 动作而非字段 CRUD，故保留领域名 hook，不套 `useUpdate`。
 */
export function AdminTicketsPage() {
  const { can } = useAdmin();
  const filters = useList();
  const actions = useTicketActions({
    reload: filters.reload,
    items: filters.data?.items ?? [],
  });

  return (
    <AdminPage
      title="工单处理"
      description="用户提交的问题、投诉与咨询集中在这里。关联订单与素材只读展示，退款与积分补偿请回订单模块执行。"
      actions={<RefreshButton loading={filters.loading} onRefresh={() => void filters.reload()} />}
    >
      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {filters.error && filters.data && <StaleError error={filters.error} onRetry={filters.reload} />}

      <FiltersView
        draft={filters.draft}
        onDraftChange={filters.patchDraft}
        keyword={filters.keyword}
        onKeywordChange={filters.setKeyword}
        chips={filters.appliedChips}
        onApply={filters.applyFilters}
        onReset={filters.resetFilters}
      />

      <SavedViewBar
        pageKey="tickets"
        appliedFilters={filters.appliedFilters}
        draftFilters={filters.draftFilters}
        onApplyDraft={filters.applyFilters}
        onApply={filters.applyView}
      />

      <Panel title="工单列表" note="按日期、状态、类型、优先级、用户邮箱与关键词筛选">
        <ListView
          rows={filters.data?.items ?? []}
          loading={filters.loading}
          error={filters.error}
          hasFilter={filters.hasFilter}
          current={(filters.params.page as number) || 1}
          pageSize={(filters.params.pageSize as number) || 20}
          total={filters.data?.total ?? 0}
          onRetry={filters.reload}
          onResetFilters={filters.resetFilters}
          onOpen={actions.setDetailId}
          canClaim={can('ticket.handle')}
          onClaim={(id) => void actions.claimRow(id)}
          onPageChange={(page, size) => filters.setPage(page, size)}
        />
      </Panel>

      <ShowView
        open={actions.detailId !== null}
        detail={actions.detail}
        loading={actions.detailLoading}
        error={actions.detailError}
        reply={actions.reply}
        busy={actions.busy}
        canHandle={can('ticket.handle')}
        canRefund={can('order.refund')}
        canDelete={can('ticket.delete')}
        replyDirty={actions.replyDirty}
        assignees={actions.assignees}
        hasPrev={actions.hasPrev}
        hasNext={actions.hasNext}
        onClose={actions.requestCloseDetail}
        onRetry={() => {
          if (actions.detailId) void actions.loadDetail(actions.detailId);
        }}
        onReplyChange={actions.setReply}
        onSendReply={(visibility) => void actions.sendReply(visibility)}
        onChangeStatus={(to) => void actions.changeStatus(to)}
        onChangePriority={(priority) => void actions.changePriority(priority)}
        onAssign={(assigneeId) => void actions.assignTo(assigneeId)}
        onAssignSelf={() => void actions.assignSelf()}
        onUnassign={() => void actions.unassign()}
        onOpenTransfer={() => actions.setTransferOpen(true)}
        onDelete={() => actions.setDeleteOpen(true)}
        onPrev={() => actions.openAdjacent(-1)}
        onNext={() => actions.openAdjacent(1)}
      />

      {actions.detail && (
        <TicketTransferDialog
          open={actions.transferOpen}
          ticketNo={actions.detail.ticketNo}
          assignees={actions.assignees}
          defaultAssigneeId={actions.detail.assigneeId}
          loading={actions.busy}
          onCancel={() => actions.setTransferOpen(false)}
          onConfirm={(assigneeId, note) => void actions.transferTicket(assigneeId, note)}
        />
      )}
      {actions.detail && (
        <ConfirmDialog
          open={actions.deleteOpen}
          title={`删除工单 ${actions.detail.ticketNo}`}
          confirmText="删除工单"
          danger
          loading={actions.busy}
          description="删除后工单与全部回复将从列表消失，无法恢复。订单、积分与退款记录不受影响。"
          impact={[
            `工单号：${actions.detail.ticketNo}`,
            `标题：${actions.detail.subject}`,
            `提交人：${actions.detail.user.email}`,
            `回复数：${actions.detail.replies.length + 1} 条（含首条描述）`,
          ]}
          onCancel={() => actions.setDeleteOpen(false)}
          onConfirm={() => void actions.removeTicket()}
        />
      )}
    </AdminPage>
  );
}
