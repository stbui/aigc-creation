import { useState } from 'react';
import { AdminPage, BATCH_DELETE_CONFIRM, StatCards } from './components';
import { useAdmin } from './hooks';
import { adminCreditsApi, adminUsersApi } from './api';
import type { AdminCreditRow } from './types';
import { BatchAdjustDrawer } from './BatchAdjustDrawer';
import { CreditDetailDrawer } from './CreditDetailDrawer';
import { CreditAdjustDialog } from './CreditAdjustDialog';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useBatchDelete } from './useBatchDelete';
import { useList } from './useList';
import { useWriteLock } from './useWriteLock';

/**
 * 积分账本 (B-49~B-52)。
 *
 * ## 只增不改的对账基础
 *
 * 余额永远从 `CreditLot` 推导，流水（`CreditLedger`）只追加。所以这里
 * 「余额」与「累计获得 / 消耗」是两类数：前者是当前可用（含已过期扣除），
 * 后者是历史总量。把它们混在一列会让运营以为「余额对不上流水」——
 * 实际上是过期回收与退款扣回不进「累计消耗」。
 *
 * ## 人工调整保留业务依据
 *
 * 积分是可变现资产，单条调整与批量调整都会写入积分流水，并保留调整备注。
 *
 * ## 模块划分
 *
 * - `useList`：取数、筛选草稿、URL 同步、勾选裁剪与本页统计；
 * - `useWriteLock` / `useBatchDelete`：批量删除 / 清除的写操作骨架与目标持有；
 * - `FiltersView` / `ListView`：筛选条与列表面板（含批量动作条与统计卡）；
 * - `CreditDetailDrawer` / `BatchAdjustDrawer`：单用户明细与批量调整两个写抽屉，
 *   各自持有自己的草稿与幂等键状态机，本目录自有的领域组件（非 CRUD 视图）；
 * - 本文件只保留页面编排。
 */
export function AdminCreditsPage() {
  const { can } = useAdmin();
  const list = useList();
  const { busy, run } = useWriteLock();
  const batchDelete = useBatchDelete();
  const [detail, setDetail] = useState<AdminCreditRow | null>(null);
  const [adjustUser, setAdjustUser] = useState<AdminCreditRow | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);

  const confirmDelete = () => {
    if (!batchDelete.targets?.length) return;
    const ids = batchDelete.targets.map((row) => row.userId);
    // 已注销视图下删除 = 物理清除；正常视图下删除 = 软注销
    const purge = list.purging;
    void run(
      () => adminUsersApi.batch(ids, purge ? 'purge' : 'delete', BATCH_DELETE_CONFIRM),
      {
        success: purge
          ? `已彻底清除 ${ids.length} 个已注销账号`
          : `已注销 ${ids.length} 个账号，资金记录已匿名保留`,
        failure: purge ? '批量清除失败' : '批量删除失败',
        then: () => {
          batchDelete.cancel();
          list.setSelected([]);
          // 注销成功后从正常账号列表移除已注销账号，不能只清空勾选状态。
          list.reload();
          // 抽屉里正开着某个被删账号时一起关掉，否则会停在已不存在的数据上
          if (detail && ids.includes(detail.userId)) setDetail(null);
        },
      },
    );
  };

  return (
    <AdminPage
      title="积分账本"
      description="查看账号余额、积分批次和明细记录。"
    >
      <StatCards
        columns={3}
        className="mb-3"
        items={[
          { label: '账号数量', value: list.data?.total ?? '—', hint: '当前筛选结果' },
          { label: '本页积分余额', value: list.pageSummary.balance, hint: '仅统计当前页' },
          {
            label: '本页即将到期',
            value: list.pageSummary.expiring,
            hint: '未来 30 天内到期',
            tone: list.pageSummary.expiring > 0 ? 'warn' : undefined,
          },
        ]}
      />

      <FiltersView
        email={list.email}
        from={list.from}
        to={list.to}
        onEmailChange={list.setEmail}
        onDateChange={({ from, to }) => {
          list.setFrom(from);
          list.setTo(to);
        }}
        onDatePreset={list.applyDatePreset}
        status={list.status ?? 'normal'}
        onStatusChange={(value) => list.setStatus(value as 'normal' | 'deleted' | undefined)}
        appliedChips={list.appliedChips}
        hasFilter={list.hasFilter}
        onApply={list.applyQuery}
        onReset={list.reset}
      />

      <ListView
        rows={list.rows}
        total={list.data?.total ?? 0}
        page={list.data?.page ?? 1}
        pageSize={list.data?.pageSize ?? 20}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.reload()}
        purging={list.purging}
        balanceTotal={list.pageSummary.balance}
        expiringTotal={list.pageSummary.expiring}
        selectedCount={list.selected.length}
        selectedRows={list.selectedRows}
        canDeleteUsers={list.canDeleteUsers}
        canAdjust={can('credit.adjust')}
        onBatchAdjust={() => setBatchOpen(true)}
        deleting={busy}
        deleteTargets={batchDelete.targets}
        hasFilter={list.hasFilter}
        selfId={list.me?.id}
        onClearFilter={list.reset}
        onSelectedChange={list.setSelected}
        onRequestDelete={batchDelete.requestDelete}
        onCancelDelete={batchDelete.cancel}
        onConfirmDelete={() => void confirmDelete()}
        onOpenDetail={setDetail}
        onAdjust={setAdjustUser}
        onPageChange={(page, size) => list.setPage(page, size)}
      />

      {detail && (
        <CreditDetailDrawer
          user={detail}
          onClose={() => setDetail(null)}
        />
      )}

      <CreditAdjustDialog
        user={adjustUser}
        open={Boolean(adjustUser)}
        onClose={() => setAdjustUser(null)}
        onChanged={() => {
          list.reload();
        }}
      />

      <BatchAdjustDrawer
        open={batchOpen}
        users={list.selectedRows}
        onClose={() => setBatchOpen(false)}
        onDone={() => {
          setBatchOpen(false);
          list.reload();
        }}
      />
    </AdminPage>
  );
}
