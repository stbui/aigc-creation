import { Plus } from 'lucide-react';
import { AdminPage, ActionButton, RefreshButton, StaleError } from './components';
import { useAdmin, useToast } from './hooks';
import { CreateView } from './CreateView';
import { DeleteConfirm } from './DeleteConfirm';
import { EditView } from './EditView';
import { ListView } from './ListView';
import { useUserGroupColumns } from './UserGroupColumns';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { useGroupForm } from './useGroupForm';
import { useList } from './useList';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';

/**
 * 用户分组（`/admin/user-groups`）。
 *
 * 分组决定三件事：倍率（同一次调用扣多少）、可见渠道、按模型的覆盖价格。
 * 本仓没有 `users.user_group` 列 —— 分组由会员套餐映射而来，没有有效会员的
 * 用户落在默认分组 `default`，所以「默认分组」不允许删除。
 *
 * `code` 创建后不可改：会员套餐按编码映射分组，改编码等于把存量会员整体换组。
 *
 * ## 模块划分
 *
 * 整表渲染（客户端）：取数与渠道目录在 `useList`，表单草稿在 `useGroupForm`，
 * 三条写路径共用一把互斥锁（`useWriteLock` 注入 `useCreate` / `useUpdate` /
 * `useDelete`）；列表 / 新建 / 编辑 / 删除确认各自成板块视图。本文件只做编排。
 */
export function AdminUserGroupsPage() {
  const { can } = useAdmin();
  const toast = useToast();
  const writable = can('user_group.write');

  const list = useList();
  const { busy, run } = useWriteLock();
  const create = useCreate(run);
  const update = useUpdate(run);
  const del = useDelete(run);
  const form = useGroupForm();

  const columns = useUserGroupColumns({
    writable,
    channels: list.channels,
    onEdit: form.openEdit,
    onDelete: del.requestDelete,
  });

  const submit = async () => {
    const payload = form.build();
    if (!payload.ok) {
      // 校验失败：直接把首条错误文案作为 toast 弹出，不发请求
      toast.error(payload.error);
      return;
    }
    const ok = form.editing
      ? await update.update(form.editing.id, payload.body)
      : await create.create(payload.body);
    if (ok) {
      form.reset();
      await list.reload({ silent: true });
    }
  };

  return (
    <AdminPage
      title="用户分组"
      description="决定倍率、可见渠道与按模型的覆盖价格。分组由会员套餐映射，没有有效会员的用户落在默认分组。"
      actions={
        <>
          <RefreshButton loading={list.loading} onRefresh={() => void list.reload()} />
          <ActionButton variant="default" size="sm" icon={Plus} disabled={!writable} onClick={form.openCreate}>
            新建分组
          </ActionButton>
        </>
      }
    >
      <ListView
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        writable={writable}
        onRetry={() => void list.reload()}
        onEdit={form.openEdit}
        onDelete={del.requestDelete}
      />

      <CreateView
        open={form.open && form.editing === null}
        draft={form.draft}
        isDirty={form.isDirty}
        saving={busy}
        writable={writable}
        channels={list.channels}
        onPatch={form.patch}
        onToggleChannel={form.toggleChannel}
        onAddOverride={form.addOverride}
        onUpdateOverride={form.updateOverride}
        onRemoveOverride={form.removeOverride}
        onClose={form.reset}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        editing={form.editing}
        draft={form.draft}
        isDirty={form.isDirty}
        saving={busy}
        writable={writable}
        channels={list.channels}
        onPatch={form.patch}
        onToggleChannel={form.toggleChannel}
        onAddOverride={form.addOverride}
        onUpdateOverride={form.updateOverride}
        onRemoveOverride={form.removeOverride}
        onClose={form.reset}
        onSubmit={() => void submit()}
      />

      <DeleteConfirm
        target={del.target ? { name: del.target.name, userCount: del.target.userCount } : null}
        saving={busy}
        onCancel={del.cancel}
        onConfirm={() => void del.remove()}
      />
    </AdminPage>
  );
}
