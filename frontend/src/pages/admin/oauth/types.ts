import type { AdminSettingValue, AdminSettings } from '../../../types/api';
import type { UseFormReturn } from 'react-hook-form';

export interface OAuthAdminProvider {
  id: string; name: string; type: 'google' | 'github' | 'feishu' | 'wechat' | 'oidc'; enabled: boolean;
  clientId: string; clientSecret?: string; redirectUri: string;
  authorizationEndpoint: string; tokenEndpoint: string; userinfoEndpoint: string;
  scopes: string; clientSecretConfigured?: boolean;
}

export type { AdminSettingValue, AdminSettings } from '../../../types/api';
export type OAuthSettingGroup = AdminSettings['groups'][number];
export type OAuthSettingItem = OAuthSettingGroup['items'][number];
export type OAuthDraft = Record<string, AdminSettingValue>;
export type OAuthForm = UseFormReturn<OAuthDraft>;

export interface OAuthChange {
  key: string;
  label: string;
  from: string;
  to: string;
}
