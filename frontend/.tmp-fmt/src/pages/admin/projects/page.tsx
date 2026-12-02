import { useMemo, useState } from 'react';
import { FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { ActionButton, AdminPage, BatchBar, ConfirmDialog, type AdminColumn } from './components';
import { useAdmin, useToast } from './hooks';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { ProjectDeleteConfirm } from './ProjectDeleteConfirm';
import { formatDateTime } from './utils';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { useDeleteMany } from './useDeleteMany';
import { useList } from './useList';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';
import type { ProjectFormValues } from './ProjectFormFields';
import type { AdminProject, Project } from './types';

export function AdminProjectsPage() {
  const { can } = useAdmin();
  const toast = useToast();
  const writable = can('project.write');
  const deletable = can('project.delete');
  const list = useList();
  const { run } = useWriteLock();
  const create = useCreate(run);
  const update = useUpdate(run);
  const del = useDelete(run);
  const delMany = useDeleteMany(run, list.reload);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProject | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (project: AdminProject) => {
    setEditing(project);
    setFormOpen(true);
  };
  const submit = (values: ProjectFormValues, target: AdminProject | null) => {
    const operation = target
      ? update.update(target.id, values.name.trim())
      : create.create({ name: values.name.trim(), ownerId: values.ownerId });
    return operation as Promise<Project | null>;
  };

  const onSaved = (project: Project, mode: 'create' | 'update') => {
    toast.success(mode === 'create' ? `已创建项目「${project.name}」` : '项目名称已更新');
    setFormOpen(false);
    setEditing(null);
    list.reload();
  };

  const columns = useMemo<Array<AdminColumn<AdminProject>>>(() => [
    { key: 'name', title: '项目名称', width: 220, cellTitle: (row) => row.name, render: (row) => <span className="block max-w-[220px] truncate font-medium">{row.name}</span> },
    { key: 'ownerName', title: '所属用户', width: 230, cellTitle: (row) => row.ownerEmail, render: (row) => <div className="min-w-0"><div className="truncate">{row.ownerName || '未命名用户'}</div><div className="truncate text-xs text-muted-foreground">{row.ownerEmail}</div></div> },
    { key: 'assetCount', title: '素材数', width: 90, align: 'right', render: (row) => <span className="tabular-nums">{row.assetCount}</span> },
    { key: 'taskCount', title: '任务数', width: 90, align: 'right', render: (row) => <span className="tabular-nums">{row.taskCount}</span> },
    { key: 'createdAt', title: '创建时间', width: 170, render: (row) => formatDateTime(row.createdAt) },
    {
      key: 'ops', title: '操作', width: 150, align: 'right', fixed: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {writable && (
            <ActionButton
              variant="ghost"
              size="sm"
              icon={Pencil}
              onClick={() => openEdit(row)}
            >
              编辑
            </ActionButton>
          )}
          {deletable && (
            <ActionButton
              variant="destructive"
              size="sm"
              icon={Trash2}
              onClick={() => del.requestDelete(row)}
            >
              删除
            </ActionButton>
          )}
        </div>
      ),
    },
  ], [deletable, del, writable]);

  const emptyAction = writable ? <ActionButton icon={FolderPlus} onClick={openCreate}>新建项目</ActionButton> : undefined;

  return (
    <AdminPage title="项目分类" actions={<ActionButton icon={FolderPlus} disabled={!writable} onClick={openCreate}>新建项目</ActionButton>}>
      <FiltersView
        keyword={list.keyword}
        email={list.email}
        from={list.from}
        to={list.to}
        hasAppliedFilters={Boolean(list.appliedKeyword || list.appliedEmail || list.appliedFrom || list.appliedTo)}
        onKeywordChange={list.setKeyword}
        onEmailChange={list.setEmail}
        onDateChange={({ from, to }) => {
          list.setFrom(from);
          list.setTo(to);
        }}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
      />
      <ListView rows={list.data?.items ?? []} columns={columns} loading={list.loading} error={list.error} onRetry={list.reload} emptyAction={emptyAction} page={list.page} pageSize={list.pageSize} total={list.data?.total ?? 0} selected={delMany.selected} onSelectedChange={delMany.setSelected} onPageChange={(page, size) => { delMany.setSelected([]); list.setPage(size === list.pageSize ? page : 1); list.setPageSize(size); }} />
      <BatchBar count={delMany.selected.length} unit="个项目">
        <ActionButton variant="destructive" onClick={delMany.requestDeleteMany}>批量删除</ActionButton>
        <ActionButton variant="ghost" onClick={() => delMany.setSelected([])}>清除选择</ActionButton>
      </BatchBar>
      <CreateView open={formOpen && editing === null} onClose={() => setFormOpen(false)} onSaved={onSaved} onSubmit={submit} />
      <EditView open={formOpen && editing !== null} editing={editing} onClose={() => setFormOpen(false)} onSaved={onSaved} onSubmit={submit} />
      {del.target && (
        <ProjectDeleteConfirm
          target={del.target}
          onCancel={del.cancel}
          onRemove={(moveAssetsTo) => del.remove(moveAssetsTo)}
          onDeleted={() => {
            del.cancel();
            list.reload();
          }}
        />
      )}
      {delMany.confirmOpen && (
        <ConfirmDialog
          open
          title="批量删除项目"
          description={`将删除选中的 ${delMany.selected.length} 个项目。删除后无法恢复；含素材的项目会逐条失败并保留。`}
          danger
          confirmText="批量删除"
          onCancel={delMany.cancel}
          onConfirm={() => void delMany.removeMany()}
        />
      )}
    </AdminPage>
  );
}
