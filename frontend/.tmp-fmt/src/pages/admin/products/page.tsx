import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPage, ConfirmDialog, StaleError } from './components';
import { useAdmin, useToast } from './hooks';
import { buildProductPayload } from './utils';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { useList } from './useList';
import { useProductForm } from './useProductForm';
import { useProductStatus } from './useProductStatus';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';

/**
 * 商品管理（`/admin/products`，B-34~B-36）。
 *
 * 积分包与增值商品的价目表。改价只影响之后的下单，历史订单按下单时的快照结算。
 *
 * ## 删除的边界：只有「从没卖出去过」的 SKU 能删
 *
 * 已产生订单的商品不做物理删除 —— 退款与积分回收要回查该 SKU 的原价与发放积分，
 * 删掉后对账无从追溯（`OrderItem.productId` 也是 RESTRICT 外键）。这类商品请改为
 * 下架：C 端立即不可购买，历史订单照常展示。列表接口带回 `orderCount`，前台在打开
 * 确认弹窗之前就拦下并给出可执行提示，不让运营先点确认再吃一个 409。后端仍会再
 * 校验一次，防并发窗口。
 *
 * ## 为什么价格用「元」输入、「分」存储
 *
 * 库里一律整数分（浮点算钱会在对账时出现 0.01 的差异，且无法复现）。
 * 转换只在回填与提交两处发生，见 `utils.ts`。
 *
 * ## 为什么一次全量拉取、客户端筛选分页
 *
 * 商品是运营维护的小数据集（几十个），全量拉取比服务端分页更符合
 * 「一眼看全卖什么」的心智；分页只解决渲染长度，不改变数据口径。统计卡始终
 * 基于完整目录计算，不受筛选影响。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，表单草稿在 `useProductForm`，四条写路径共用一把互斥锁
 * （`useWriteLock` 注入 `useCreate` / `useUpdate` / `useProductStatus` / `useDelete`）；
 * 列表 / 筛选 / 新建 / 编辑各自成视图。本文件只做编排、校验分发与 `?create=1` 深链。
 */
export function AdminProductsPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('product.write');
  const deletable = can('product.delete');

  const list = useList();
  const { busy, run } = useWriteLock(() => void list.reload());
  const form = useProductForm();
  const create = useCreate(run);
  const update = useUpdate(run);
  const status = useProductStatus(run);
  const del = useDelete(run);

  /**
   * 命令面板「新建商品」带 ?create=1 进入：只打开表单，不自动保存。
   * 消费后置位 ref，避免地址栏参数仍在时每次渲染都重开表单。
   */
  const [searchParams] = useSearchParams();
  const createIntentApplied = useRef(false);
  useEffect(() => {
    if (searchParams.get('create') !== '1' || createIntentApplied.current) return;
    createIntentApplied.current = true;
    form.openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  /** 表单校验集中在 `buildProductPayload`：首条错误文案弹出，不落请求。 */
  const submit = async () => {
    const payload = buildProductPayload(form.draft, form.editing);
    if (!payload.ok) {
      toast.error(payload.error);
      return;
    }
    const ok = form.editing
      ? await update.update(form.editing.id, payload.update)
      : await create.create(payload.create);
    if (ok) form.close();
  };

  return (
    <AdminPage
      title="商品管理"
      description="积分包与增值商品的价目表。改价只影响之后的下单，历史订单按下单时的快照结算。"
      actions={
        writable ? undefined : (
          <span className="text-xs text-muted-foreground">
            当前账号无 product.write 权限，仅可查看
          </span>
        )
      }
    >
      <FiltersView
        q={list.q}
        onQChange={list.setQ}
        status={list.status}
        onStatusChange={list.setStatus}
        grantType={list.grantType}
        onGrantTypeChange={list.setGrantType}
        onReset={list.resetFilters}
        hasFilter={list.hasFilter}
        appliedChips={list.appliedChips}
      />

      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {list.error && list.rows.length > 0 && (
        <StaleError error={list.error} onRetry={() => void list.reload()} />
      )}

      <ListView
        pageRows={list.pageRows}
        total={list.total}
        statsSource={list.statsSource}
        page={list.page}
        pageSize={list.pageSize}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.reload()}
        writable={writable}
        deletable={deletable}
        saving={busy}
        filtered={list.hasFilter}
        onClearFilter={list.resetFilters}
        onCreate={form.openCreate}
        onEdit={form.openEdit}
        onToggle={(row) => void status.toggle(row)}
        onDelete={del.requestDelete}
        onPageChange={list.changePage}
      />

      <CreateView
        open={form.open && form.creating}
        draft={form.draft}
        dirty={form.dirty}
        saving={busy}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        product={form.editing}
        draft={form.draft}
        dirty={form.dirty}
        saving={busy}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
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
