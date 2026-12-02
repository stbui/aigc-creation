import { useMemo, useState } from 'react';
import { FolderPlus } from 'lucide-react';
import { ActionButton, AdminPage, RowMenu, type AdminColumn, type RowMenuItem } from './components';
import { useAdmin, useToast } from './hooks';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { ProjectDeleteConfirm } from './ProjectDeleteConfirm';
import { formatDateTime } from './utils';
import { useDelete } from './useDelete';
import { useList } from './useList';
import type { AdminProject, Project } from './types';

export function AdminProjectsPage() {
  const { can } = useAdmin();
  const toast = useToast();
  const writable = can('project.write');
  const deletable = can('project.delete');
  const list = useList();
  const del = useDelete(async (operation, options) => {
    try {
      await operation();
      toast.success(options.success);
      options.then?.();
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : options.failure);
      return false;
    }
  });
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
      key: 'ops', title: '操作', width: 90, align: 'right', fixed: 'right',
      render: (row) => {
        const items: RowMenuItem[] = [];
        if (writable) items.push({ key: 'edit', label: '编辑', onSelect: () => openEdit(row) });
        if (deletable) items.push({ key: 'delete', label: '删除', danger: true, separator: writable, onSelect: () => del.requestDelete(row) });
        return <RowMenu label={`项目 ${row.name} 更多操作`} items={items} />;
      },
    },
  ], [deletable, del, writable]);

  const emptyAction = writable ? <ActionButton icon={FolderPlus} onClick={openCreate}>新建项目</ActionButton> : undefined;

  return (
    <AdminPage title="项目分类" actions={<ActionButton icon={FolderPlus} disabled={!writable} onClick={openCreate}>新建项目</ActionButton>}>
      <FiltersView keyword={list.keyword} appliedKeyword={list.appliedKeyword} onKeywordChange={list.setKeyword} onApply={list.applyFilters} onReset={list.resetFilters} />
      <ListView rows={list.data?.items ?? []} columns={columns} loading={list.loading} error={list.error} onRetry={list.reload} emptyAction={emptyAction} page={list.page} pageSize={list.pageSize} total={list.data?.total ?? 0} onPageChange={(page, size) => { list.setPage(size === list.pageSize ? page : 1); list.setPageSize(size); }} />
      <CreateView open={formOpen && editing === null} onClose={() => setFormOpen(false)} onSaved={onSaved} />
      <EditView open={formOpen && editing !== null} editing={editing} onClose={() => setFormOpen(false)} onSaved={onSaved} />
      {del.target && <ProjectDeleteConfirm target={del.target} onCancel={del.cancel} onDeleted={() => { del.cancel(); list.reload(); }} />}
    </AdminPage>
  );
}
