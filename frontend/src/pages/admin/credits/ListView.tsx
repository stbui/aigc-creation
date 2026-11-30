import { Trash2 } from 'lucide-react';
import {
  ActionButton,
  AdminDataTable,
  BatchBar,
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
  onPageChange,
}: ListViewProps) {
  const columns = useCreditColumns({ onOpenDetail });

  return (
    <>
      <Panel
        title="用户积分总览"
        note={
          purging
            ? '已注销账号只能物理清除；有订单 / 流水 / 发票的账号会被拒绝并原样保留'
            : '按注册时间倒序；点击整行查看批次与流水，勾选后可批量注销账号'
        }
        extra={<RefreshButton loading={loading} onRefresh={onRetry} />}
      >
        {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
        {error && rows.length > 0 && <StaleError error={error} onRetry={onRetry} />}

        <BatchBar count={selectedCount} unit="个账户">
          <span
            className={
              selectedCount > BATCH_DELETE_LIMIT
                ? 'text-xs font-medium text-destructive'
                : 'text-xs text-muted-foreground'
            }
          >
            {selectedCount > BATCH_DELETE_LIMIT
              ? `${purging ? '清除' : '删除'}单次最多 ${BATCH_DELETE_LIMIT} 个账号，请分批处理`
              : purging
                ? '物理清除：删除账号及残量数据，不可恢复；有资金记录的账号会被拒绝'
                : '删除即注销：清空作品、任务、素材与积分批次，资金记录匿名保留'}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <ActionButton
              variant="destructive"
              size="sm"
              icon={Trash2}
              disabled={deleting || selectedCount > BATCH_DELETE_LIMIT}
              onClick={() => onRequestDelete(selectedRows, selectedCount)}
            >
              {purging ? '批量清除账号' : '批量删除账号'}
            </ActionButton>
            <ActionButton variant="ghost" size="sm" onClick={() => onSelectedChange([])}>
              清除选择
            </ActionButton>
          </div>
        </BatchBar>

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
          // 勾选数已由上方 BatchBar 显示，表格底部不再重复一遍
          hideSelectionSummary
          // 正常视图勾选 = 注销；已注销视图勾选 = 物理清除。两种都可勾，只排除自己
          rowSelectable={(row) => row.userId !== selfId}
          rowSelectLabel={(row) => `选择账户 ${row.email}`}
          minWidth={1100}
          emptyText={
            hasFilter
              ? '没有符合条件的用户。'
              : purging
                ? '没有已注销的账号。'
                : '还没有可查看的用户。'
          }
          emptyAction={
            hasFilter ? (
              <ActionButton variant="secondary" size="sm" onClick={onClearFilter}>
                清除筛选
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
          mode={purging ? 'purge' : 'soft'}
          targets={deleteTargets.map((row) => ({ id: row.userId, email: row.email }))}
          clearedNote={
            purging
              ? '这些已注销账号的残量数据'
              : `积分批次与余额（合计 ${deleteTargets.reduce(
                  (sum, row) => sum + row.balance,
                  0,
                )} 积分）、作品、任务、素材`
          }
          loading={deleting}
          onCancel={onCancelDelete}
          onConfirm={onConfirmDelete}
        />
      )}
    </>
  );
}
