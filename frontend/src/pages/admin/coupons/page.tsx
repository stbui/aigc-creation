import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import {
  AdminPage,
  ActionButton,
  StaleError,
} from './components';
import {
  useAdmin,
  useAdminExport,
  useToast,
} from './hooks';
import { marketingApi } from './api';
import { buildCouponPayload } from './utils';
import { CreateView } from './CreateView';
import { DeleteConfirm } from './DeleteConfirm';
import { EditView } from './EditView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useCouponColumns } from './CouponColumns';
import { useCreate } from './useCreate';
import { useCouponStatus } from './useCouponStatus';
import { useCouponForm } from './useCouponForm';
import { useDelete } from './useDelete';
import { useList } from './useList';
import { useUpdate } from './useUpdate';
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
 * 取数与筛选在 `useList`，表单草稿在 `useCouponForm`，四条写路径共用一把互斥锁
 * （`useWriteLock` 注入 `useCreate` / `useUpdate` / `useCouponStatus` / `useDelete`）；
 * 列表 / 筛选 / 新建 / 编辑各自成视图。本文件只做编排、校验分发与 `?create=1` 深链。
 */
export function AdminCouponsPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('marketing.write');
  const canExport = can('data.export');

  const list = useList();
  const { busy, run } = useWriteLock(list.reload);
  const create = useCreate(run);
  const update = useUpdate(run);
  const status = useCouponStatus(run);
  const del = useDelete(run);
  const form = useCouponForm();
  const columns = useCouponColumns({
    writable,
    busy,
    onEdit: form.openEdit,
    onToggle: (row) => void status.toggle(row),
    onDelete: del.requestDelete,
  });
  const { exporting, runExport } = useAdminExport(toast);

  /**
   * 命令面板「新建优惠券」带 ?create=1 进入：只打开表单，不自动保存。
   * 消费后置位 ref，避免地址栏参数仍在时每次渲染都重开表单。
   */
  const [searchParams] = useSearchParams();
  const createIntentApplied = useRef(false);
  useEffect(() => {
    if (searchParams.get('create') !== '1' || createIntentApplied.current) return;
    createIntentApplied.current = true;
    form.openCreate();
  }, [searchParams, form.openCreate]);

  /** 表单校验集中在 `buildCouponPayload`：首条错误文案塞进抽屉表单错误态，不落请求。 */
  const submit = async () => {
    const payload = buildCouponPayload(form.form, form.editing);
    if (typeof payload === 'string') {
      form.setFormError(payload);
      return;
    }
    const ok = form.editing
      ? await update.update(form.editing.id, payload)
      : await create.create(payload);
    if (ok) form.close();
  };

  /** 导出走已生效的筛选条件 —— 必须与屏幕上的列表同口径 */
  const exportCsv = () =>
    runExport(
      () =>
        marketingApi.exportCoupons({
          keyword: list.appliedFilters.keyword,
          type: list.appliedFilters.type,
          status: list.appliedFilters.status,
        }),
      '导出已开始下载',
    );

  return (
    <AdminPage
      title="优惠券"
      description="发放范围、使用条件、有效期与限用。有历史订单的券只能停用；从未产生订单的券可删除。"
      actions={
        writable ? (
          <ActionButton size="sm" icon={Plus} onClick={form.openCreate}>
            新建优惠券
          </ActionButton>
        ) : (
          <span className="text-xs text-muted-foreground">当前账号无 marketing.write 权限，仅可查看</span>
        )
      }
    >
      <FiltersView
        keyword={list.keyword}
        onKeywordChange={list.setKeyword}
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
        canExport={canExport}
        exporting={exporting}
        busy={busy}
        hasFilter={list.hasFilter}
        onExport={exportCsv}
        onEdit={form.openEdit}
        onToggle={(row) => void status.toggle(row)}
        onDelete={del.requestDelete}
        onPageChange={list.setPage}
        onRetry={() => void list.reload()}
        onResetFilters={list.resetFilters}
        onCreate={form.openCreate}
      />

      <CreateView
        open={form.open && form.editing === null}
        form={form.form}
        dirty={form.dirty}
        busy={busy}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        coupon={form.editing}
        form={form.form}
        dirty={form.dirty}
        busy={busy}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <DeleteConfirm
        target={del.target}
        saving={busy}
        onCancel={del.cancel}
        onConfirm={() => void del.remove()}
      />
    </AdminPage>
  );
}
