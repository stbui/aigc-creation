import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { AdminPage, ActionButton, ConfirmDialog, StaleError } from './components';
import { useAdmin } from './hooks';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useCouponColumns } from './CouponColumns';
import { useCouponForm } from './useCouponForm';
import { useCouponStatus } from './useCouponStatus';
import { useDelete } from './useDelete';
import { useList } from './useList';
import { useWriteLock } from './useWriteLock';

/**
 * 优惠券（`/admin/coupons`）。
 *
 * 从未产生订单的券可以删除；有历史订单的券只能停用。创建 / 编辑走全量
 * 表单，面额在表单内一律用「元」与「万分比」，只在提交时换算一次，避免
 * 同一份数据在页面里出现两套单位。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，表单（react-hook-form + zod）在 `useCouponForm`，
 * 四条写路径共用一把互斥锁（`useWriteLock` 注入 `useCreate` / `useUpdate` /
 * `useCouponStatus` / `useDelete`）；列表 / 筛选各自成视图，抽屉由页面挂载，
 * 两个模式各一份表单实例，切换记录不会残留上一条的值。
 */
export function AdminCouponsPage() {
  const { can } = useAdmin();
  const writable = can('marketing.write');

  const list = useList();
  const { busy, run } = useWriteLock(list.reload);
  const status = useCouponStatus(run);
  const del = useDelete(run);
  const create = useCouponForm({ run });
  const edit = useCouponForm({ run });
  const columns = useCouponColumns({
    writable,
    busy,
    onEdit: edit.openEdit,
    onToggle: (row) => void status.toggle(row),
    onDelete: del.requestDelete,
  });
  /**
   * 命令面板「新建优惠券」带 ?create=1 进入：只打开表单，不自动保存。
   * 消费后置位 ref，避免地址栏参数仍在时每次渲染都重开表单。
   */
  const [searchParams] = useSearchParams();
  const createIntentApplied = useRef(false);
  useEffect(() => {
    if (searchParams.get('create') !== '1' || createIntentApplied.current) return;
    createIntentApplied.current = true;
    create.openCreate();
  }, [searchParams, create.openCreate]);

  return (
    <AdminPage
      title="优惠券"
      description="管理券码、优惠规则、使用范围和有效期。"
      actions={
        writable ? (
          <ActionButton size="sm" icon={Plus} onClick={create.openCreate}>
            创建优惠券
          </ActionButton>
        ) : (
          <span className="text-xs text-muted-foreground">
            当前账号无 marketing.write 权限，仅可查看
          </span>
        )
      }
    >
      <FiltersView
        code={list.code}
        name={list.name}
        from={list.from}
        to={list.to}
        onCodeChange={list.setCode}
        onNameChange={list.setName}
        onDateChange={({ from, to }) => {
          list.setFrom(from);
          list.setTo(to);
        }}
        type={list.type}
        onTypeChange={list.setType}
        status={list.status}
        onStatusChange={list.setStatus}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
        hasFilter={list.hasFilter}
        appliedChips={list.appliedChips}
      />

      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {list.error && list.rows.length > 0 && (
        <StaleError error={list.error} onRetry={() => void list.reload()} />
      )}

      <ListView
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
        writable={writable}
        busy={busy}
        hasFilter={list.hasFilter}
        onToggle={(row) => void status.toggle(row)}
        onDelete={del.requestDelete}
        onPageChange={list.setPage}
        onRetry={() => void list.reload()}
        onResetFilters={list.resetFilters}
        onCreate={create.openCreate}
      />

      <CreateView
        open={create.formOpen}
        form={create.form}
        busy={busy || create.busy}
        dirty={create.dirty}
        onClose={create.close}
        onSubmit={create.submit}
      />

      <EditView
        open={edit.formOpen}
        form={edit.form}
        busy={busy || edit.busy}
        dirty={edit.dirty}
        onClose={edit.close}
        onSubmit={edit.submit}
      />

      <ConfirmDialog
        open={del.target !== null}
        title="删除"
        description="删除后无法恢复。"
        danger
        confirmText="删除"
        loading={busy}
        onCancel={del.cancel}
        onConfirm={() => void del.remove()}
      />
    </AdminPage>
  );
}
