import { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Save } from 'lucide-react';
import {
  type AdminForm,
  ControlledSelectField,
  ControlledTextField,
  FormDrawer,
  FormField,
  TextField,
} from './components';
import { useProjectUsers } from './useProjectUsers';
import type { ProjectFormValues } from './utils';
import type { AdminProject } from './types';

/**
 * 后台项目新建 / 重命名。
 *
 * 新建时必须选择归属用户；编辑时归属用户只读，避免项目 owner 与素材 owner
 * 脱节。用户列表按关键词查询，默认加载前 100 个正常账号，保证大账号量下仍
 * 能通过邮箱或名称找到目标用户。
 *
 * 表单值与校验由 react-hook-form + zod（`useProjectForm`）持有，本组件只描述
 * 字段布局；用户搜索框是驱动下拉选项的本地状态，不属于提交字段。
 */
export function ProjectFormDrawer({
  open,
  editing,
  form,
  busy,
  dirty,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: AdminProject | null;
  form: AdminForm<ProjectFormValues>;
  busy: boolean;
  dirty: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const [userKeyword, setUserKeyword] = useState('');
  const {
    users,
    loading: usersLoading,
    error: usersError,
  } = useProjectUsers(open, editing, userKeyword);

  useEffect(() => {
    if (!open) return;
    setUserKeyword('');
  }, [open, editing]);

  const ownerId = form.watch('ownerId');
  const selectedOwnerLabel = users.find((user) => user.id === ownerId);
  const ownerOptions = useMemo(() => {
    if (!editing) {
      const options = users.map((user) => ({
        value: user.id,
        label: user.name ? `${user.name} · ${user.email}` : user.email,
      }));
      // 搜索条件变化后仍保留已选用户，避免下拉框因选项消失而显示空白。
      if (ownerId && !options.some((option) => option.value === ownerId)) {
        options.unshift({
          value: ownerId,
          label: selectedOwnerLabel
            ? selectedOwnerLabel.name
              ? `${selectedOwnerLabel.name} · ${selectedOwnerLabel.email}`
              : selectedOwnerLabel.email
            : '已选择用户',
        });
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
  }, [editing, selectedOwnerLabel, users, ownerId]);

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title={editing ? `编辑项目 · ${editing.name}` : '新建项目'}
      description={editing ? '仅修改项目名称；归属用户不会改变。' : undefined}
      dirty={dirty}
      busy={busy}
      submitLabel={editing ? '保存' : '创建项目'}
      submitIcon={editing ? Save : FolderPlus}
      onSubmit={onSubmit}
    >
      <ControlledTextField
        control={form.control}
        name="name"
        label="项目名称"
        required
        hint="用于素材库中的项目分组，最多 80 个字符。"
        ariaLabel="项目名称"
        maxLength={80}
        showCount
        placeholder="例如：双十一主视觉"
        disabled={busy}
      />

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
              disabled={busy}
              onChange={setUserKeyword}
            />
          </FormField>

          <ControlledSelectField
            control={form.control}
            name="ownerId"
            label="所属用户"
            required
            hint={usersLoading ? '正在加载用户…' : '默认展示前 100 个账号，可用上方搜索缩小范围。'}
            ariaLabel="所属用户"
            options={ownerOptions}
            placeholder={usersLoading ? '正在加载用户…' : '请选择所属用户'}
            disabled={busy || usersLoading}
          />
          {usersError && <p className="text-xs text-destructive">{usersError}</p>}
        </>
      )}
    </FormDrawer>
  );
}
