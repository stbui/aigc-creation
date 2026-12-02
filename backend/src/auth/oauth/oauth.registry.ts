import { Injectable } from '@nestjs/common';
import { SettingsService } from '../../common/settings.service';
import { buildOAuthProviders } from './oauth.providers';
import { OAuthProvider, OAuthProviderInfo } from './oauth.types';

/**
 * OAuth provider 注册表。
 *
 * provider 从后台系统设置动态装配；启用判定 = 页面开关打开 && 凭据齐全。
 */
@Injectable()
export class OAuthRegistryService {
  constructor(private readonly settings: SettingsService) {}

  async list(): Promise<OAuthProviderInfo[]> {
    const providers = await this.providers();
    return providers.map((p) => ({
      id: p.id,
      name: p.name,
      enabled: this.isEnabled(p),
    }));
  }

  /** 未启用或未知 provider 一律返回 undefined，控制器统一报 404 */
  async get(id: string): Promise<OAuthProvider | undefined> {
    const provider = (await this.providers()).find((p) => p.id === id);
    return provider && this.isEnabled(provider) ? provider : undefined;
  }

  private async providers(): Promise<OAuthProvider[]> {
    const configured = await this.settings.get<string>('oauth.providers').catch(() => '');
    const secret = await this.settings.getSecret('oauth.providers').catch(() => '');
    const providers = this.parse(secret || configured);
    if (providers.length > 0) return buildOAuthProviders(providers);

    const [google, github, generic] = await Promise.all([
      this.readLegacy('google'),
      this.readLegacy('github'),
      this.readLegacy('generic'),
    ]);
    return buildOAuthProviders([google, github, generic]);
  }

  private parse(raw: string) {
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list.filter((item) => item && typeof item.id === 'string') : [];
    } catch {
      return [];
    }
  }

  private async readLegacy(provider: 'google' | 'github' | 'generic') {
    const prefix = `oauth.${provider}`;
    const [enabled, name, clientId, clientSecret, redirectUri, authorizationEndpoint, tokenEndpoint, userinfoEndpoint, scopes] = await Promise.all([
      this.settings.get<boolean>(`${prefix}.enabled`),
      this.settings.get<string>(`${prefix}.name`).catch(() => ''),
      this.settings.get<string>(`${prefix}.clientId`),
      this.settings.getSecret(`${prefix}.clientSecret`),
      this.settings.get<string>(`${prefix}.redirectUri`),
      this.settings.get<string>(`${prefix}.authorizationEndpoint`).catch(() => ''),
      this.settings.get<string>(`${prefix}.tokenEndpoint`).catch(() => ''),
      this.settings.get<string>(`${prefix}.userinfoEndpoint`).catch(() => ''),
      this.settings.get<string>(`${prefix}.scopes`),
    ]);
    return {
      id: provider,
      type: (provider === 'generic' ? 'oidc' : provider) as 'google' | 'github' | 'oidc',
      enabled,
      name: name || provider,
      clientId,
      clientSecret,
      redirectUri,
      authorizationEndpoint,
      tokenEndpoint,
      userinfoEndpoint,
      scopes: scopes.split(',').map((item) => item.trim()).filter(Boolean),
    };
  }

  private isEnabled(provider: OAuthProvider): boolean {
    return provider.enabled;
  }
}
