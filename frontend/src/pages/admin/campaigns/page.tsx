import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { AdminPage, ActionButton, ConfirmDialog, Notice, Panel, StaleError } from './components';
import { useAdmin } from './hooks';
import { CampaignFormDrawer } from './CampaignFormDrawer';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { useCampaignColumns } from './CampaignColumns';
import { useDelete } from './useDelete';
import { useCampaignForm } from './useCampaignForm';
import { useList } from './useList';
import { useCampaignStatus } from './useCampaignStatus';
import { useWriteLock } from './useWriteLock';

/**
 * 限时活动（`/admin/campaigns`）。
 *
 * 三种类型共用一张表：限时价（商品 + 活动价）、限时免费（能力清单）、
 * 弹窗位（标题 / 正文 / CTA）。`effective` 是后端按时间窗与开关算出的派生
 * 状态，列表与状态筛选都以它为准；人工 `status` 只决定「有没有上线」。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，表单（react-hook-form + zod）在 `useCampaignForm`，
 * 四条写路径共用一把互斥锁（`useWriteLock` 注入 `useCreate` / `useUpdate` /
 * `useCampaignStatus` / `useDelete`）；列表 / 筛选各自成板块视图，新建与编辑
 * 各挂一份表单实例。本文件只做编排与 `?create=1` 深链。
 */
export function AdminCampaignsPage() {
  const { can } = useAdmin();
  const writable = can('marketing.write');
  const readable = can('marketing.read');

  const [searchParams] = useSearchParams();

  const list = useList();
  const { busy, run } = useWriteLock();
  const status = useCampaignStatus(run);
  const del = useDelete(run);
  const create = useCampaignForm({ run, onSaved: list.reload });
  const edit = useCampaignForm({ run, onSaved: list.reload });

  const columns = useCampaignColumns({
    writable,
    busy,
    onEdit: edit.openEdit,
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
    create.openCreate();
  }, [searchParams, create.openCreate]);

  /*
   * 列表 GET 要求 marketing.read；没有它的账号连列表都拉不到，
   * 不能渲染一个写着「仅可查看」却 403 的表格。
   */
  if (!readable) {
    return (
      <AdminPage title="限时活动" description="限时价 / 限时免费 / 弹窗位。">
        <Panel title="活动列表">
          <Notice tone="warn" className="mb-0">
            当前账号没有 marketing.read
            权限，无法查看活动列表。如需只读访问，请联系管理员调整角色权限。
          </Notice>
        </Panel>
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title="限时活动"
      description="管理限时价格、限时免费和弹窗活动。"
      actions={
        <ActionButton variant="default" size="sm" icon={Plus} onClick={create.openCreate}>
            创建活动
        </ActionButton>
      }
    >
      <FiltersView
        keyword={list.keyword}
        from={list.from}
        to={list.to}
        onKeywordChange={list.setKeyword}
        onDateChange={({ from, to }) => { list.setFrom(from); list.setTo(to); }}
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
        busy={busy}
        hasFilter={list.hasFilter}
        onEdit={edit.openEdit}
        onToggle={(row) => void status.toggle(row)}
        onDelete={del.requestDelete}
        onPageChange={list.setPage}
        onRetry={() => void list.reload()}
        onResetFilters={list.resetFilters}
        onCreate={create.openCreate}
      />

      <CampaignFormDrawer
        open={create.formOpen}
        editing={null}
        form={create.form}
        dirty={create.dirty}
        busy={busy || create.busy}
        onClose={create.close}
        onSubmit={create.submit}
      />

      <CampaignFormDrawer
        open={edit.formOpen}
        editing={edit.editing}
        form={edit.form}
        dirty={edit.dirty}
        busy={busy || edit.busy}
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
