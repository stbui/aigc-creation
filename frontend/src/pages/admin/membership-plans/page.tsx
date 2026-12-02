import { AdminPage, ConfirmDialog, StaleError } from './components';
import { useAdmin, useToast } from './hooks';
import { buildPlanPayload } from './utils';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { ListView } from './ListView';
import { PlanStatusConfirm } from './PlanStatusConfirm';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { useList } from './useList';
import { usePlanForm } from './usePlanForm';
import { usePlanStatus } from './usePlanStatus';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';

/**
 * 会员套餐管理（`/admin/membership-plans`）。
 *
 * 会员套餐与积分包是两套商品：会员按周期生效、带权益快照，积分包一次性发放。
 *
 * 四条约束：
 * 1. 套餐编码创建后不可改（订单与外部对账靠它认套餐）；
 * 2. 下架不影响存量会员，已付周期的权益仍按 `Membership.perksSnapshot` 执行；
 * 3. 改价/改权益/上下架都必须写原因，保留业务变更依据；
 * 4. 只有无会员、无订单且非 free 的套餐可以删除，其余只能下架。
 *
 * ## 模块划分
 *
 * 取数在 `useList`，表单草稿在 `usePlanForm`，四条写路径共用一把互斥锁
 * （`useWriteLock` 注入 `useCreate` / `useUpdate` / `usePlanStatus` / `useDelete`）；
 * 上下架与删除的待确认目标由各自的 hook 持有，页面只把「请求」与「确认」两端接起来。
 * 本文件只做编排与「校验后分发」。
 */
export function AdminMembershipPlansPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const writable = can('product.write');

  const list = useList();
  const { busy, run } = useWriteLock(() => void list.reload());
  const form = usePlanForm();
  const create = useCreate(run);
  const update = useUpdate(run);
  const status = usePlanStatus(run);
  const del = useDelete(run);

  /** 表单校验集中在 `buildPlanPayload`：首条错误文案弹出，不落请求。 */
  const submit = async () => {
    const payload = buildPlanPayload(form.draft, {
      creating: form.creating,
      editingCode: form.editing?.code ?? null,
    });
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
      title="会员套餐"
      description="会员按周期生效，权益在下单时快照到用户订阅上；改价或改权益只影响之后的订单。"
      actions={
        writable ? undefined : (
          <span className="text-xs text-muted-foreground">
            当前账号无 product.write 权限，仅可查看
          </span>
        )
      }
    >
      {list.error && list.rows.length > 0 && (
        <StaleError error={list.error} onRetry={() => void list.reload()} />
      )}

      <ListView
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        onRetry={() => void list.reload()}
        writable={writable}
        saving={busy}
        onCreate={form.openCreate}
        onEdit={form.openEdit}
        onToggle={status.requestToggle}
        onDelete={del.requestDelete}
      />

      <CreateView
        open={form.open && form.creating}
        draft={form.draft}
        dirty={form.dirty}
        saving={busy}
        groupChoices={list.groupChoices}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        plan={form.editing}
        draft={form.draft}
        dirty={form.dirty}
        saving={busy}
        groupChoices={list.groupChoices}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <PlanStatusConfirm
        target={status.target}
        saving={busy}
        onCancel={status.cancel}
        onConfirm={() => void status.toggle()}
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
