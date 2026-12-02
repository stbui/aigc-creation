import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FolderPlus, Save } from 'lucide-react';
import { FormDrawer } from './components';
import { ProjectFormFields, type ProjectFormValues } from './ProjectFormFields';
import { useProjectUsers } from './useProjectUsers';
import type { AdminProject, Project } from './types';

interface ProjectFormDrawerProps {
  open: boolean;
  editing: AdminProject | null;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
  onSubmit: (values: ProjectFormValues, editing: AdminProject | null) => Promise<Project | null>;
}

/**
 * 后台项目新建 / 重命名。
 *
 * 新建时必须选择归属用户；编辑时归属用户只读，避免项目 owner 与素材 owner
 * 脱节。用户列表按关键词查询，默认加载前 100 个正常账号，保证大账号量下仍
 * 能通过邮箱或名称找到目标用户。
 */
export function ProjectFormDrawer({ open, editing, onClose, onSaved, onSubmit }: ProjectFormDrawerProps) {
  const {
    control,
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    reset,
    watch,
  } = useForm<ProjectFormValues>({
    defaultValues: { name: '', ownerId: '' },
    mode: 'onSubmit',
  });
  const [userKeyword, setUserKeyword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { users, loading: usersLoading, error: usersError } = useProjectUsers(
    open,
    editing,
    userKeyword,
  );

  useEffect(() => {
    if (!open) return;
    reset({ name: editing?.name ?? '', ownerId: editing?.ownerId ?? '' });
    setUserKeyword('');
    setFormError(null);
  }, [editing, open]);

  const values = watch();
  const selectedOwnerLabel = users.find((user) => user.id === values.ownerId);
  const ownerOptions = useMemo(() => {
    if (!editing) {
      const options = users.map((user) => ({
        value: user.id,
        label: user.name ? `${user.name} · ${user.email}` : user.email,
      }));
      // 搜索条件变化后仍保留已选用户，避免下拉框因选项消失而显示空白。
      if (values.ownerId && !options.some((option) => option.value === values.ownerId)) {
        options.unshift({
          value: values.ownerId,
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
  }, [editing, selectedOwnerLabel, users, values.ownerId]);

  const save = async (values: ProjectFormValues) => {
    if (isSubmitting) return;
    setFormError(null);
    const project = await onSubmit(values, editing);
    if (!project) {
      setFormError('保存失败，请检查填写内容后重试');
      return;
    }
    onSaved(project, editing ? 'update' : 'create');
    onClose();
  };

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="sm"
      title={editing ? `编辑项目 · ${editing.name}` : '新建项目'}
      description={editing ? '仅修改项目名称；归属用户不会改变。' : undefined}
      dirty={isDirty}
      busy={isSubmitting}
      formError={formError}
      submitLabel={editing ? '保存' : '创建项目'}
      submitIcon={editing ? Save : FolderPlus}
      onSubmit={() => void handleSubmit(save)()}
    >
      <ProjectFormFields
        control={control}
        errors={errors}
        editing={editing}
        userKeyword={userKeyword}
        users={users}
        usersLoading={usersLoading}
        usersError={usersError}
        disabled={isSubmitting}
        ownerOptions={ownerOptions}
        onUserKeywordChange={setUserKeyword}
      />
    </FormDrawer>
  );
}
