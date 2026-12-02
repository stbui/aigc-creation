import { Controller } from 'react-hook-form';
import { ActionButton, AdminPage, EmptyState, ListError, Panel, RefreshButton, SelectField, SwitchField, TextField, ToneBadge } from './components';
import { OAUTH_TYPE_OPTIONS } from './constants';
import { useAdmin, useOAuthConfig } from './hooks';

export function AdminOAuthPage() {
  const { can } = useAdmin();
  const editable = can('setting.write');
  const model = useOAuthConfig();
  if (model.loading && !model.providers.length) return <AdminPage title="第三方登录" description="加载中…"><Panel title="第三方登录">加载中…</Panel></AdminPage>;
  if (model.error && !model.providers.length) return <ListError error={model.error} onRetry={() => void model.reload()} />;
  return <AdminPage title="第三方登录" description="管理任意数量的 OAuth/OIDC 服务商。" actions={<><RefreshButton loading={model.loading} onRefresh={() => void model.reload()} />{editable && <ActionButton onClick={() => model.open()}>新增服务商</ActionButton>}</>}>
    {model.providers.length === 0 ? <EmptyState title="暂无 OAuth 服务商" /> : model.providers.map((provider) => <Panel key={provider.id} title={provider.name} note={`${provider.type} · ${provider.id}`} extra={<div className="flex items-center gap-2"><ToneBadge tone={provider.enabled ? 'success' : 'neutral'}>{provider.enabled ? '已启用' : '已停用'}</ToneBadge>{editable && <><ActionButton size="xs" variant="ghost" onClick={() => model.open(provider)}>编辑</ActionButton><ActionButton size="xs" variant="ghost" onClick={() => void model.remove(provider.id)}>删除</ActionButton></>}</div>}><div className="text-[13px] text-muted-foreground">回调地址：{provider.redirectUri || '未配置'}</div></Panel>)}
    {model.editing && <Panel title={model.editing.id ? `编辑 ${model.editing.name}` : '新增 OAuth 服务商'}>
      <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void model.save(); }}>
        {(['id','name','clientId','clientSecret','redirectUri','authorizationEndpoint','tokenEndpoint','userinfoEndpoint','scopes'] as const).map((key) => <div key={key} className="grid grid-cols-[180px_minmax(0,1fr)] items-start gap-x-4 gap-y-1"><label className="pt-2 text-[13px] font-medium">{key}：</label><Controller control={model.form.control} name={key} render={({ field }) => <TextField value={String(field.value ?? '')} onChange={field.onChange} disabled={!editable || (key === 'id' && Boolean(model.editing?.id))} type={key === 'clientSecret' ? 'password' : 'text'} placeholder={key === 'clientSecret' && model.editing?.id ? '留空保持不变' : '请输入'} />} /><p className="col-start-2 text-[12px] text-muted-foreground">{key === 'clientSecret' ? '密钥加密保存，留空保持原值。' : '请填写该服务商的配置值。'}</p></div>)}
        <div className="grid grid-cols-[180px_minmax(0,1fr)] items-start gap-x-4 gap-y-1"><label className="pt-2 text-[13px] font-medium">协议类型：</label><Controller control={model.form.control} name="type" render={({ field }) => <SelectField value={field.value} onChange={field.onChange} options={OAUTH_TYPE_OPTIONS.map((option) => ({ value: option.value, label: option.label }))} ariaLabel="协议类型" />} /><p className="col-start-2 text-[12px] text-muted-foreground">Google/GitHub 使用内置资料映射，其他服务商使用标准 OIDC 字段。</p></div>
        <div className="grid grid-cols-[180px_minmax(0,1fr)] items-center gap-4"><span className="text-[13px] font-medium">启用：</span><Controller control={model.form.control} name="enabled" render={({ field }) => <SwitchField checked={field.value} onChange={field.onChange} disabled={!editable} ariaLabel="启用" />} /></div>
        <div className="flex justify-end gap-2"><ActionButton type="button" variant="outline" onClick={model.close}>取消</ActionButton><ActionButton type="submit" disabled={model.saving}>{model.saving ? '保存中…' : '保存'}</ActionButton></div>
      </form>
    </Panel>}
  </AdminPage>;
}
