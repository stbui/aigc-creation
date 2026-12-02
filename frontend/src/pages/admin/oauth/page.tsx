import {
  ActionButton,
  AdminPage,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextField,
  EmptyState,
  FormDrawer,
  ListError,
  PageSkeleton,
  Panel,
  RefreshButton,
  StaleError,
} from './components';
import { OAUTH_PRESETS, OAUTH_TYPE_OPTIONS } from './constants';
import { useAdmin, useOAuthConfig } from './hooks';
import { OAuthProviderCard } from './OAuthProviderCard';

export function AdminOAuthPage() {
  const { can } = useAdmin();
  const editable = can('setting.write');
  const model = useOAuthConfig();

  if (model.loading && !model.providers.length) {
    return (
      <AdminPage title="第三方登录" description="管理用户可用的第三方登录方式。">
        <PageSkeleton title={undefined} panels={1} panelRows={4} />
      </AdminPage>
    );
  }
  if (model.error && !model.providers.length) {
    return <ListError error={model.error} onRetry={() => void model.reload()} />;
  }

  return (
    <AdminPage
      title="第三方登录"
      description="管理用户可用的第三方登录方式。"
      actions={
        <>
          <RefreshButton loading={model.loading} onRefresh={() => void model.reload()} />
          {editable && (
            <ActionButton
              onClick={() => model.open()}
              disabled={model.providers.length > 0}
              ariaLabel={
                model.providers.length > 0
                  ? '只能配置一个 OAuth 服务商，请编辑现有配置'
                  : '新增服务商'
              }
            >
              新增服务商
            </ActionButton>
          )}
        </>
      }
    >
      {model.error && model.providers.length > 0 && (
        <StaleError error={model.error} onRetry={() => void model.reload()} />
      )}
      {model.providers.length === 0 ? (
        <Panel>
          <EmptyState
            title="暂无第三方登录服务商"
            description="添加 GitHub、飞书或微信后，登录页会按启用状态展示对应入口。"
            action={editable ? <ActionButton onClick={() => model.open()}>新增服务商</ActionButton> : undefined}
          />
        </Panel>
      ) : (
        <section data-testid="admin-oauth-provider-list">
          <div className="mb-3">
            <h2 className="text-[14px] font-semibold text-foreground">已配置服务商</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">仅支持配置 1 个服务商，可编辑、启用或停用当前配置。</p>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {model.providers.map((provider) => (
              <OAuthProviderCard
                key={provider.id}
                provider={provider}
                editable={editable}
                onEdit={() => model.open(provider)}
                onRemove={() => void model.remove(provider.id)}
              />
            ))}
          </div>
        </section>
      )}

      {model.editing && (
        <FormDrawer
          open
          onClose={model.close}
          size="md"
          title={model.editing.id ? `编辑 ${model.editing.name}` : '新增第三方登录服务商'}
          description="保存后无需重启；启用前请确认回调地址与平台后台完全一致。"
          busy={model.saving}
          dirty={model.form.formState.isDirty}
          formError={model.saveError}
          submitDisabled={!editable || (!model.editing.id && !model.form.formState.isDirty)}
          onSubmit={() => void model.save()}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-border-row bg-surface-muted px-3 py-3">
              <span className="text-[13px] font-medium text-foreground">快速预设</span>
              {OAUTH_PRESETS.map((preset) => (
                <ActionButton
                  key={preset.id}
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => model.form.reset({
                    ...model.form.getValues(),
                    ...preset,
                    enabled: model.form.getValues('enabled'),
                    clientId: model.form.getValues('clientId'),
                    clientSecret: model.form.getValues('clientSecret'),
                    redirectUri: model.form.getValues('redirectUri'),
                  }, { keepDirty: true })}
                >
                  {preset.name}
                </ActionButton>
              ))}
              <span className="basis-full text-[12px] leading-5 text-muted-foreground">
                仅填充协议和官方端点，不覆盖凭据、回调地址与启用状态。
              </span>
            </div>
            <ControlledTextField control={model.form.control} name="id" label="服务商 ID" required disabled={Boolean(model.editing.id) || !editable} ariaLabel="服务商 ID" hint="创建后不可修改；建议使用 github、feishu 或 wechat。" placeholder="如 github" maxLength={80} />
            <ControlledTextField control={model.form.control} name="name" label="显示名称" required disabled={!editable} ariaLabel="显示名称" placeholder="如 GitHub" maxLength={120} />
            <ControlledSelectField control={model.form.control} name="type" label="协议类型" required disabled={!editable} ariaLabel="协议类型" options={OAUTH_TYPE_OPTIONS.map((option) => ({ value: option.value, label: option.label }))} hint="GitHub、飞书和微信使用内置资料映射；其他服务商使用标准 OIDC 字段。" />
            <ControlledTextField control={model.form.control} name="clientId" label="Client ID / App ID" required disabled={!editable} ariaLabel="Client ID 或 App ID" placeholder="填写平台分配的应用标识" maxLength={1000} />
            <ControlledTextField control={model.form.control} name="clientSecret" label="Client Secret / App Secret" required={!model.editing.id} disabled={!editable} ariaLabel="Client Secret 或 App Secret" type="password" hint="加密保存；编辑已有服务商时留空表示保持原值。" placeholder={model.editing.id ? '留空保持原值' : '填写平台分配的应用密钥'} maxLength={2000} />
            <ControlledTextField control={model.form.control} name="redirectUri" label="回调地址" required disabled={!editable} ariaLabel="OAuth 回调地址" hint="必须与第三方平台登记的地址完全一致。" placeholder="如 https://example.com/api/v1/auth/oauth/github/callback" maxLength={1000} />
            <ControlledTextField control={model.form.control} name="authorizationEndpoint" label="授权端点" required disabled={!editable} ariaLabel="授权端点" placeholder="https://..." maxLength={1000} />
            <ControlledTextField control={model.form.control} name="tokenEndpoint" label="Token 端点" required disabled={!editable} ariaLabel="Token 端点" placeholder="https://..." maxLength={1000} />
            <ControlledTextField control={model.form.control} name="userinfoEndpoint" label="UserInfo 端点" required disabled={!editable} ariaLabel="UserInfo 端点" placeholder="https://..." maxLength={1000} />
            <ControlledTextField control={model.form.control} name="scopes" label="Scopes" required disabled={!editable} ariaLabel="OAuth Scopes" hint="使用英文逗号分隔，例如 read:user,user:email。" placeholder="如 openid,email,profile" maxLength={500} />
            <ControlledSwitchField control={model.form.control} name="enabled" label="启用登录" disabled={!editable} ariaLabel="启用登录" hint="启用后会出现在 C 端登录页。" />
          </div>
        </FormDrawer>
      )}
    </AdminPage>
  );
}
