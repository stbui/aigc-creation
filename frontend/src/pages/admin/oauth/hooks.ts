import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useAdmin } from '../../../context/AdminContext';
import { useAdminResource } from '~/admin-ui/components/admin';
import { useToast } from '~/admin-ui/providers/ToastProvider';
import { oauthAdminApi } from './api';
import type { OAuthAdminProvider } from './types';

export { useAdmin, useAdminResource, useToast };

const EMPTY: OAuthAdminProvider = {
  id: '', name: '', type: 'oidc', enabled: false, clientId: '', clientSecret: '',
  redirectUri: '', authorizationEndpoint: '', tokenEndpoint: '', userinfoEndpoint: '', scopes: 'openid,email,profile',
};

export function useOAuthConfig() {
  const toast = useToast();
  const { data: providers, loading, error, reload } = useAdminResource(() => oauthAdminApi.list());
  const [editing, setEditing] = React.useState<OAuthAdminProvider | null>(null);
  const [saving, setSaving] = React.useState(false);
  const form = useForm<OAuthAdminProvider>({ defaultValues: EMPTY });
  const open = (provider?: OAuthAdminProvider) => {
    form.reset(provider ? { ...provider, clientSecret: '' } : EMPTY);
    setEditing(provider ?? EMPTY);
  };
  const close = () => setEditing(null);
  const save = form.handleSubmit(async (value) => {
    setSaving(true);
    try {
      await oauthAdminApi.save(value);
      close();
      await reload();
      toast.success('OAuth 服务商已保存');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'OAuth 服务商保存失败');
    } finally {
      setSaving(false);
    }
  });
  const remove = async (id: string) => {
    if (!window.confirm('确定删除这个 OAuth 服务商吗？')) return;
    try { await oauthAdminApi.remove(id); await reload(); toast.success('OAuth 服务商已删除'); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : 'OAuth 服务商删除失败'); }
  };
  return { providers: providers ?? [], loading, error, reload, form, editing, saving, open, close, save, remove };
}

export type OAuthConfigModel = ReturnType<typeof useOAuthConfig>;
