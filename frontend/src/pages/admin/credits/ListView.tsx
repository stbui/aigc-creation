import { Coins, Trash2 } from 'lucide-react';
import {
  ActionButton,
  AdminDataTable,
  BatchDeleteUsersDialog,
  Panel,
  RefreshButton,
  StaleError,
} from './components';
import { BATCH_DELETE_LIMIT } from './components';
import { useCreditColumns } from './useCreditColumns';
import type { AdminCreditRow } from './types';

interface ListViewProps {
  rows: AdminCreditRow[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  purging: boolean;
  balanceTotal: number;
  expiringTotal: number;
  selectedCount: number;
  selectedRows: AdminCreditRow[];
  canDeleteUsers: boolean;
  canAdjust: boolean;
  onBatchAdjust: () => void;
  deleting: boolean;
  deleteTargets: AdminCreditRow[] | null;
  hasFilter: boolean;
  /** 当前登录账号；不能勾选自己（避免把自己注销）。 */
  selfId: string | undefined;
  /** 有筛选但列表为空时，空态的「清除筛选」回调。 */
  onClearFilter: () => void;
  onSelectedChange: (ids: string[]) => void;
  onRequestDelete: (rows: AdminCreditRow[], selectedCount: number) => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onOpenDetail: (row: AdminCreditRow) => void;
  onAdjust: (row: AdminCreditRow) => void;
  onPageChange: (page: number, size: number) => void;
}

/**
 * 积分账本列表面板：统计卡 + 批量动作条 + 用户积分总览表。
 *
 * 批量动作放在表格上方而不是页面顶部：勾选发生在表内，操作按钮贴着选择区，
 * 视线不用来回跳。删除的是「用户」不是积分记录 —— 积分只能通过扣减流水
 * 调整（余额必须恒等于 Σ 批次剩余），所以这里批量删除的文案始终带这层说明。
 *
 * 统计卡始终基于完整目录计算，不受筛选影响；「本页余额合计 / 30 天内到期」
 * 只统计当前页，hint 里写明，避免运营当成全站总量。
 */
export function ListView({
  rows,
  total,
  page,
  pageSize,
  loading,
  error,
  onRetry,
  purging,
  balanceTotal,
  expiringTotal,
  selectedCount,
  selectedRows,
  canDeleteUsers,
  canAdjust,
  onBatchAdjust,
  deleting,
  deleteTargets,
  hasFilter,
  selfId,
  onClearFilter,
  onSelectedChange,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
  onOpenDetail,
  onAdjust,
  onPageChange,
}: ListViewProps) {
  const columns = useCreditColumns({
    onOpenDetail,
    onAdjust,
    onRequestDelete: (row) => onRequestDelete([row], 1),
    canDelete: (row) => canDeleteUsers && row.userId !== selfId,
    canAdjust,
  });

  return (
    <>
      <Panel
        title="用户积分总览"
        note={
          purging
            ? '已注销账号只能彻底清除；有订单、支付或发票记录的账号无法清除'
            : undefined
        }
        extra={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {selectedCount > 0 && (
              <>
                <span className="whitespace-nowrap text-xs font-medium text-foreground">
                  已选 {selectedCount} 个
                </span>
                <ActionButton
                  variant="destructive"
                  size="sm"
                  icon={Trash2}
                  disabled={deleting || selectedCount > BATCH_DELETE_LIMIT}
                  onClick={() => onRequestDelete(selectedRows, selectedCount)}
                >
                  批量注销
                </ActionButton>
                <ActionButton
                  variant="ghost"
                  size="sm"
                  disabled={deleting}
                  onClick={() => onSelectedChange([])}
                >
                取消选择
                </ActionButton>
              </>
            )}
            {canAdjust && selectedCount > 0 && (
              <ActionButton variant="secondary" size="sm" icon={Coins} onClick={onBatchAdjust}>
                批量调整积分
              </ActionButton>
            )}
            <RefreshButton loading={loading} onRefresh={onRetry} />
          </div>
        }
      >
        {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
        {error && rows.length > 0 && <StaleError error={error} onRetry={onRetry} />}

        <AdminDataTable<AdminCreditRow>
          rows={rows}
          columns={columns}
          rowKey={(row) => row.userId}
          loading={loading}
          error={rows.length === 0 ? error : null}
          onRetry={onRetry}
          onRowClick={onOpenDetail}
          selectable={canDeleteUsers}
          selected={selectedRows.map((row) => row.userId)}
          onSelectedChange={onSelectedChange}
          // 勾选数已由面板右上角操作区显示，表格底部不再重复一遍
          hideSelectionSummary
          // 正常视图勾选 = 注销；已注销视图勾选 = 物理清除。两种都可勾，只排除自己
          rowSelectable={(row) => row.userId !== selfId}
          rowSelectLabel={(row) => `选择账户 ${row.email}`}
          minWidth={1100}
          emptyText={
            hasFilter
              ? '没有找到符合条件的账号。'
              : purging
                ? '没有已注销的账号。'
                : '暂无账号积分记录。'
          }
          emptyAction={
            hasFilter ? (
              <ActionButton variant="secondary" size="sm" onClick={onClearFilter}>
                清除条件
              </ActionButton>
            ) : undefined
          }
          pagination={{
            current: page,
            pageSize,
            total,
            unit: '个账户',
            onChange: onPageChange,
          }}
        />
      </Panel>

      {deleteTargets && (
        <BatchDeleteUsersDialog
          count={deleteTargets.length}
          loading={deleting}
          onCancel={onCancelDelete}
          onConfirm={onConfirmDelete}
        />
      )}
    </>
  );
}
