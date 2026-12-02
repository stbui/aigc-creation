/** 本目录唯一的后台设置接口入口；OAuth 与其它设置共用同一事实源。 */
import { request } from '../../../lib/api';
import type { OAuthAdminProvider } from './types';

export const oauthAdminApi = {
  list: () => request<OAuthAdminProvider[]>('/admin/oauth/providers'),
  save: (provider: OAuthAdminProvider) => request<OAuthAdminProvider[]>(`/admin/oauth/providers/${encodeURIComponent(provider.id)}`, { method: 'PUT', body: provider }),
  remove: (id: string) => request<OAuthAdminProvider[]>(`/admin/oauth/providers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
