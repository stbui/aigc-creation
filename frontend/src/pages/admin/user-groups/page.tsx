import { Plus } from 'lucide-react';
import { AdminPage, ActionButton, ConfirmDialog, RefreshButton, StaleError } from './components';
import { useAdmin } from './hooks';
import { ListView } from './ListView';
import { useUserGroupColumns } from './UserGroupColumns';
import { UserGroupFormDrawer } from './UserGroupFormDrawer';
import { useDelete } from './useDelete';
import { useGroupForm } from './useGroupForm';
import { useList } from './useList';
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
 * 整表渲染（客户端）：取数与渠道目录在 `useList`，表单（react-hook-form + zod）
 * 在 `useGroupForm`，三条写路径共用一把互斥锁（`useWriteLock` 注入 `useCreate`
 * / `useUpdate` / `useDelete`）；新建与编辑各挂一份表单实例。本文件只做编排。
 */
export function AdminUserGroupsPage() {
  const { can } = useAdmin();
  const writable = can('user_group.write');

  const list = useList();
  const { busy, run } = useWriteLock();
  const del = useDelete(run);
  const create = useGroupForm({ run, onSaved: list.reload });
  const edit = useGroupForm({ run, onSaved: list.reload });

  const columns = useUserGroupColumns({
    writable,
    channels: list.channels,
    onEdit: edit.openEdit,
    onDelete: del.requestDelete,
  });

  return (
    <AdminPage
      title="用户分组"
      description="决定倍率、可见渠道与按模型的覆盖价格。分组由会员套餐映射，没有有效会员的用户落在默认分组。"
      actions={
        <>
          <RefreshButton loading={list.loading} onRefresh={() => void list.reload()} />
          <ActionButton
            variant="default"
            size="sm"
            icon={Plus}
            disabled={!writable}
            onClick={create.openCreate}
          >
            新建分组
          </ActionButton>
        </>
      }
    >
      {list.error && list.rows.length > 0 && (
        <StaleError error={list.error} onRetry={() => void list.reload()} />
      )}

      <ListView
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        writable={writable}
        onRetry={() => void list.reload()}
        onEdit={edit.openEdit}
        onDelete={del.requestDelete}
      />

      <UserGroupFormDrawer
        open={create.formOpen}
        editing={null}
        form={create.form}
        busy={busy || create.busy}
        dirty={create.dirty}
        writable={writable}
        channels={list.channels}
        onToggleChannel={create.toggleChannel}
        onAddOverride={create.addOverride}
        onUpdateOverride={create.updateOverride}
        onRemoveOverride={create.removeOverride}
        onClose={create.close}
        onSubmit={create.submit}
      />

      <UserGroupFormDrawer
        open={edit.formOpen}
        editing={edit.editing}
        form={edit.form}
        busy={busy || edit.busy}
        dirty={edit.dirty}
        writable={writable}
        channels={list.channels}
        onToggleChannel={edit.toggleChannel}
        onAddOverride={edit.addOverride}
        onUpdateOverride={edit.updateOverride}
        onRemoveOverride={edit.removeOverride}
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
