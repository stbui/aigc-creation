import {
  AdminPage,
  ConfirmDialog,
  SavedViewBar,
  TextField,
  useAdminExport,
} from './components';
import { useAdmin, useToast } from './hooks';
import { adminInvoicesApi } from './api';
import { yuan } from './utils';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useList } from './useList';
import { useInvoiceActions } from './useInvoiceActions';

/**
 * 发票审核与开具。
 *
 * 三条业务约束决定了这一页的形状:
 *
 * 1. **一单一张有效票** —— 发票号在申请时就已占用, 驳回后重提会生成新票号。
 *    列表按发票行展示并保留完整历史, 同一订单同一时刻最多一张有效票。
 * 2. **开具不可逆** —— 票号与抬头一旦印出无法回收, 因此「开具」走高风险确认弹窗。
 *    已开具发票只能做冲红登记, 且必须填写原因并保留冲红记录。
 * 3. **金额是快照** —— 展示的是申请时算出的 `paidCents - refundedCents`,
 *    不随后续退款变化。冲红登记只固化台账, 线下税务手续仍由财务完成。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，三条写路径在 `useInvoiceActions`（开具 / 驳回 / 冲红
 * 是改发票状态的领域动作，保留领域名、不套 CRUD 名，且共用一把互斥锁）；筛选条
 * 与列表各自成板块视图，确认弹窗与保存视图条留在页面。
 */
export function AdminInvoicesPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('invoice.write');

  const list = useList();
  const actions = useInvoiceActions({ reload: list.reload });
  const { exporting, runExport } = useAdminExport(toast);

  /** 导出走已生效的筛选条件 —— 必须与屏幕上的列表同口径 */
  const exportCsv = () =>
    runExport(() => adminInvoicesApi.exportCsv(list.exportParams), '导出已开始下载');

  return (
    <AdminPage
      title="发票管理"
      description="审核并开具用户申请的开票。保留历史记录，已开具发票只能登记冲红。"
    >
      <FiltersView
        status={list.status}
        onStatusChange={list.setStatus}
        keyword={list.keyword}
        onKeywordChange={list.setKeyword}
        appliedChips={list.appliedChips}
        onApply={list.applyQuery}
        onReset={list.reset}
      />

      <SavedViewBar
        pageKey="invoices"
        appliedFilters={list.appliedFilters}
        draftFilters={list.draftFilters}
        onApply={(next) => list.applyView(next as { status?: string; keyword?: string })}
        onApplyDraft={list.applyQuery}
      />

      <ListView
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        hasFilter={list.hasFilter}
        writable={writable}
        canExport={can('data.export')}
        exporting={exporting}
        pagination={list.pagination}
        onExport={exportCsv}
        onRetry={list.reload}
        onResetFilters={list.reset}
        onAction={actions.open}
        onPreview={actions.preview}
      />

      {actions.action && (
        <ConfirmDialog
          open
          title={
            actions.action.kind === 'issue'
              ? '开具发票'
              : actions.action.kind === 'reject'
                ? '驳回开票申请'
                : '登记发票冲红'
          }
          confirmText={
            actions.action.kind === 'issue'
              ? '确认开具'
              : actions.action.kind === 'reject'
                ? '确认驳回'
                : '确认冲红'
          }
          danger={actions.action.kind !== 'issue'}
          loading={actions.busy}
          onCancel={actions.close}
          onConfirm={() => void actions.run()}
          description={
            actions.action.kind === 'issue' ? (
              <>
                <p>将为该申请生成正式票号并输出可打印发票文件，同时邮件通知用户。</p>
                <p className="text-[12px] text-muted-foreground">
                  {actions.action.row.invoiceNo} · {actions.action.row.title} · ¥{' '}
                  {yuan(actions.action.row.amountCents)}
                </p>
              </>
            ) : actions.action.kind === 'reject' ? (
              <>
                <p>驳回后用户会看到驳回原因，可重新提交申请（将占用新的票号）。</p>
                <p className="text-[12px] text-muted-foreground">
                  {actions.action.row.invoiceNo} · {actions.action.row.title} · ¥{' '}
                  {yuan(actions.action.row.amountCents)}
                </p>
              </>
            ) : (
              <>
                <p>
                  将发票登记为已冲红，并固化操作人、时间与原因。当前系统不直连税务平台，
                  线下冲红手续仍需财务完成。
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {actions.action.row.invoiceNo} · {actions.action.row.title} · ¥{' '}
                  {yuan(actions.action.row.amountCents)}
                </p>
              </>
            )
          }
          impact={
            actions.action.kind === 'issue'
              ? [`发票 ${actions.action.row.invoiceNo} → 已开具`, '生成可打印文件']
              : actions.action.kind === 'reject'
                ? [`发票 ${actions.action.row.invoiceNo} → 已驳回`, '用户可重新申请']
                : [
                    `发票 ${actions.action.row.invoiceNo} → 已冲红`,
                    '保留开具与冲红历史，不可重新申请',
                  ]
          }
          extra={
            actions.action.kind !== 'issue' ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="adm-invoice-reason" className="text-xs text-muted-foreground">
                  {actions.action.kind === 'reject'
                    ? '驳回原因（会展示给用户）：'
                    : '冲红原因（写入冲红记录）：'}
                </label>
                <TextField
                  id="adm-invoice-reason"
                  ariaLabel={actions.action.kind === 'reject' ? '驳回原因' : '冲红原因'}
                  value={actions.reason}
                  onChange={actions.setReason}
                  placeholder={
                    actions.action.kind === 'reject'
                      ? '如：抬头与税号不一致，请修改后重提'
                      : '如：用户退费，对应发票需冲红'
                  }
                  maxLength={300}
                />
              </div>
            ) : undefined
          }
        />
      )}
    </AdminPage>
  );
}