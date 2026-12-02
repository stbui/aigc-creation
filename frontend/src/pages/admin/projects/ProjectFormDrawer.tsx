import { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Save } from 'lucide-react';
import { FormDrawer, FormField, SelectField, TextField } from './components';
import { adminAssetsApi, adminUsersApi } from './api';
import type { AdminProject, AdminUserListResult, Project } from './types';

type UserRow = AdminUserListResult['items'][number];

interface ProjectFormDrawerProps {
  open: boolean;
  editing: AdminProject | null;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
}

/**
 * 后台项目新建 / 重命名。
 *
 * 新建时必须选择归属用户；编辑时归属用户只读，避免项目 owner 与素材 owner
 * 脱节。用户列表按关键词查询，默认加载前 100 个正常账号，保证大账号量下仍
 * 能通过邮箱或名称找到目标用户。
 */
export function ProjectFormDrawer({ open, editing, onClose, onSaved }: ProjectFormDrawerProps) {
  const [name, setName] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [selectedOwnerLabel, setSelectedOwnerLabel] = useState('');
  const [userKeyword, setUserKeyword] = useState('');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? '');
    setOwnerId(editing?.ownerId ?? '');
    setSelectedOwnerLabel('');
    setUserKeyword('');
    setUsers([]);
    setUsersError(null);
    setFormError(null);
    setNameError(null);
    setOwnerError(null);
  }, [editing, open]);

  useEffect(() => {
    if (!open || editing) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      setUsersLoading(true);
      setUsersError(null);
      void adminUsersApi
        .list({
          keyword: userKeyword.trim() || undefined,
          status: 'active',
          page: 1,
          pageSize: 100,
        })
        .then((result) => {
          if (alive) setUsers(result.items);
        })
        .catch((error: unknown) => {
          if (!alive) return;
          setUsers([]);
          setUsersError(error instanceof Error ? error.message : '用户列表加载失败');
        })
        .finally(() => {
          if (alive) setUsersLoading(false);
        });
    }, 200);

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [editing, open, userKeyword]);

  const ownerOptions = useMemo(() => {
    if (!editing) {
      const options = users.map((user) => ({
        value: user.id,
        label: user.name ? `${user.name} · ${user.email}` : user.email,
      }));
      // 搜索条件变化后仍保留已选用户，避免下拉框因选项消失而显示空白。
      if (ownerId && !options.some((option) => option.value === ownerId)) {
        options.unshift({ value: ownerId, label: selectedOwnerLabel || '已选择用户' });
      }
      return options;
    }
    return [
      {
        value: editing.ownerId,
        label: editing.ownerName
          ? `${editing.ownerName} · ${editing.ownerEmail}`
          : editing.ownerEmail,
      },
    ];
  }, [editing, ownerId, selectedOwnerLabel, users]);

  const dirty = Boolean(name.trim() !== (editing?.name ?? '') || (!editing && ownerId));
  const validate = () => {
    const nextNameError = name.trim() ? null : '请输入项目名称';
    const nextOwnerError = !editing && !ownerId ? '请选择所属用户' : null;
    setNameError(nextNameError);
    setOwnerError(nextOwnerError);
    return !nextNameError && !nextOwnerError;
  };

  const save = async () => {
    if (saving || !validate()) return;
    setSaving(true);
    setFormError(null);
    try {
      const project = editing
        ? await adminAssetsApi.updateProject(editing.id, name.trim())
        : await adminAssetsApi.createProject({ name: name.trim(), ownerId });
      onSaved(project, editing ? 'update' : 'create');
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : '保存失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title={editing ? `编辑项目 · ${editing.name}` : '新建项目'}
      description={editing ? '仅修改项目名称；归属用户不会改变。' : undefined}
      dirty={dirty}
      busy={saving}
      formError={formError}
      submitLabel={editing ? '保存' : '创建项目'}
      submitIcon={editing ? Save : FolderPlus}
      submitDisabled={!name.trim() || (!editing && !ownerId)}
      onSubmit={() => void save()}
    >
      <FormField
        label="项目名称"
        required
        error={nameError}
        hint="用于素材库中的项目分组，最多 80 个字符。"
      >
        <TextField
          ariaLabel="项目名称"
          value={name}
          maxLength={80}
          showCount
          placeholder="例如：双十一主视觉"
          disabled={saving}
          onChange={(value) => {
            setName(value);
            if (nameError && value.trim()) setNameError(null);
          }}
          onEnter={() => void save()}
        />
      </FormField>

      {editing ? (
        <FormField label="所属用户">
          <div className="rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-foreground">
            <div>{editing.ownerName || '未命名用户'}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{editing.ownerEmail}</div>
          </div>
        </FormField>
      ) : (
        <>
          <FormField label="搜索用户" hint="按邮箱或名称搜索正常状态账号。">
            <TextField
              ariaLabel="搜索所属用户"
              value={userKeyword}
              placeholder="输入邮箱或名称"
              disabled={saving}
              onChange={setUserKeyword}
            />
          </FormField>

          <FormField
            label="所属用户"
            required
            error={ownerError || usersError}
            hint={usersLoading ? '正在加载用户…' : '默认展示前 100 个账号，可用上方搜索缩小范围。'}
          >
            <SelectField
              ariaLabel="所属用户"
              value={ownerId || undefined}
              onChange={(value) => {
                const next = value ?? '';
                const user = users.find((candidate) => candidate.id === next);
                setOwnerId(next);
                if (next) setOwnerError(null);
                setSelectedOwnerLabel(
                  user ? (user.name ? `${user.name} · ${user.email}` : user.email) : '',
                );
              }}
              options={ownerOptions}
              placeholder={usersLoading ? '正在加载用户…' : '请选择所属用户'}
              disabled={saving || usersLoading}
            />
          </FormField>
        </>
      )}
    </FormDrawer>
  );
}
