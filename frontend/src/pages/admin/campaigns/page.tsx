import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { marketingApi } from './api';
import { AdminPage, ActionButton, Notice, Panel, StaleError } from './components';
import { useAdminExport, useAdmin, useToast } from './hooks';
import { CreateView } from './CreateView';
import { DeleteConfirm } from './DeleteConfirm';
import { EditView } from './EditView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useCampaignColumns } from './CampaignColumns';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { useCampaignForm } from './useCampaignForm';
import { useList } from './useList';
import { useCampaignStatus } from './useCampaignStatus';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';
import { buildCampaignPayload } from './utils';

/**
 * 限时活动（`/admin/campaigns`）。
 *
 * 三种类型共用一张表：限时价（商品 + 活动价）、限时免费（能力清单）、
 * 弹窗位（标题 / 正文 / CTA）。`effective` 是后端按时间窗与开关算出的派生
 * 状态，列表与状态筛选都以它为准；人工 `status` 只决定「有没有上线」。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，表单草稿在 `useCampaignForm`，四条写路径共用一把
 * 互斥锁（`useWriteLock` 注入 `useCreate` / `useUpdate` / `useCampaignStatus`
 * / `useDelete`）；列表 / 筛选 / 新建 / 编辑各自成板块视图。本文件只做编排、
 * 校验分发与 `?create=1` 深链。
 */
export function AdminCampaignsPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('marketing.write');
  const readable = can('marketing.read');

  const [searchParams] = useSearchParams();

  const list = useList();
  const { busy, run } = useWriteLock();
  const create = useCreate(run);
  const update = useUpdate(run);
  const status = useCampaignStatus(run);
  const del = useDelete(run);
  const form = useCampaignForm();
  const { exporting, runExport } = useAdminExport(toast);

  const columns = useCampaignColumns({
    writable,
    busy,
    onEdit: form.openEdit,
    onToggle: (row) => void status.toggle(row),
    onDelete: del.requestDelete,
  });

  /**
   * 命令面板「新建限时活动」带 ?create=1 进入：只打开表单，不自动保存。
   * 消费后置位 ref，避免地址栏参数仍在时每次渲染都重开表单。
   */
  const createIntentApplied = useRef(false);
  useEffect(() => {
    if (searchParams.get('create') !== '1' || createIntentApplied.current) return;
    createIntentApplied.current = true;
    form.openCreate();
  }, [searchParams, form.openCreate]);

  /** 表单校验集中在 `buildCampaignPayload`：首条错误文案塞进抽屉表单错误态，不落请求。 */
  const submit = async () => {
    const payload = buildCampaignPayload(form.form);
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
        marketingApi.exportCampaigns({
          keyword: list.keyword ?? undefined,
          type: list.type ?? undefined,
          effective: list.effective ?? undefined,
        }),
      '导出已开始下载',
    );

  /*
   * 列表 GET 要求 marketing.read；没有它的账号连列表都拉不到，
   * 不能渲染一个写着「仅可查看」却 403 的表格。
   */
  if (!readable) {
    return (
      <AdminPage title="限时活动" description="限时价 / 限时免费 / 弹窗位。">
        <Panel title="活动列表">
          <Notice tone="warn" className="mb-0">
            当前账号没有 marketing.read 权限，无法查看活动列表。如需只读访问，请联系管理员调整角色权限。
          </Notice>
        </Panel>
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title="限时活动"
      description="限时价 / 限时免费 / 弹窗位。状态为「进行中」但不在时间窗内，活动不会展示。"
      actions={
        <ActionButton variant="default" size="sm" icon={Plus} onClick={form.openCreate}>
          新建活动
        </ActionButton>
      }
    >
      <FiltersView
        keyword={list.keyword}
        onKeywordChange={list.setKeyword}
        type={list.type}
        onTypeChange={list.setType}
        effective={list.effective}
        onEffectiveChange={list.setEffective}
        appliedChips={list.appliedChips}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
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
        total={list.data?.total ?? 0}
        page={list.data?.page ?? 1}
        pageSize={list.data?.pageSize ?? 20}
        writable={writable}
        canExport={can('data.export')}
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
        formError={form.formError}
        formDirty={form.dirty}
        busy={busy}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        coupon={form.editing}
        form={form.form}
        formError={form.formError}
        formDirty={form.dirty}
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
