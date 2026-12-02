import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { FormField, SelectField, TextField } from './components';
import type { AdminProject, AdminUserListResult } from './types';

export interface ProjectFormValues {
  name: string;
  ownerId: string;
}

type UserRow = AdminUserListResult['items'][number];

interface ProjectFormFieldsProps {
  control: Control<ProjectFormValues>;
  errors: FieldErrors<ProjectFormValues>;
  editing: AdminProject | null;
  userKeyword: string;
  users: UserRow[];
  usersLoading: boolean;
  usersError: string | null;
  disabled: boolean;
  ownerOptions: Array<{ value: string; label: string }>;
  onUserKeywordChange: (value: string) => void;
}

/** 项目新建 / 编辑共用字段；字段值与校验由 react-hook-form 持有。 */
export function ProjectFormFields({
  control,
  errors,
  editing,
  userKeyword,
  users,
  usersLoading,
  usersError,
  disabled,
  ownerOptions,
  onUserKeywordChange,
}: ProjectFormFieldsProps) {
  return (
    <>
      <Controller
        name="name"
        control={control}
        rules={{
          required: '请输入项目名称',
          validate: (value) => value.trim().length > 0 || '请输入项目名称',
        }}
        render={({ field }) => (
          <FormField
            label="项目名称"
            required
            error={errors.name?.message as string | undefined}
            hint="用于素材库中的项目分组，最多 80 个字符。"
          >
            <TextField
              {...field}
              ariaLabel="项目名称"
              maxLength={80}
              showCount
              placeholder="例如：双十一主视觉"
              disabled={disabled}
            />
          </FormField>
        )}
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
              disabled={disabled}
              onChange={onUserKeywordChange}
            />
          </FormField>

          <Controller
            name="ownerId"
            control={control}
            rules={{ required: '请选择所属用户' }}
            render={({ field }) => (
              <FormField
                label="所属用户"
                required
                error={(errors.ownerId?.message as string | undefined) || usersError}
                hint={usersLoading ? '正在加载用户…' : '默认展示前 100 个账号，可用上方搜索缩小范围。'}
              >
                <SelectField
                  ariaLabel="所属用户"
                  value={field.value || undefined}
                  onChange={(value) => field.onChange(value ?? '')}
                  options={ownerOptions}
                  placeholder={usersLoading ? '正在加载用户…' : '请选择所属用户'}
                  disabled={disabled || usersLoading}
                />
              </FormField>
            )}
          />
        </>
      )}
    </>
  );
}

export type { UserRow };
