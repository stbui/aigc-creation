import { BadRequestException, Injectable } from '@nestjs/common';
import { AdminSettingsService } from './settings.service';

export interface OAuthAdminProvider {
  id: string;
  name: string;
  type: 'google' | 'github' | 'feishu' | 'wechat' | 'oidc';
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  scopes: string;
}

@Injectable()
export class OAuthAdminService {
  constructor(private readonly settings: AdminSettingsService) {}

  async list() {
    const raw = await this.settings.getSecret('oauth.providers');
    const providers = this.parse(raw);
    return providers.map(({ clientSecret, ...provider }) => ({
      ...provider,
      clientSecretConfigured: Boolean(clientSecret),
    }));
  }

  async upsert(input: OAuthAdminProvider) {
    const providers = await this.read();
    const index = providers.findIndex((provider) => provider.id === input.id);
    if (index < 0 && providers.length > 0) {
      throw new BadRequestException('只能配置一个 OAuth 服务商；请编辑现有服务商或先删除后再新增。');
    }
    const previous = index >= 0 ? providers[index] : undefined;
    const next = {
      ...input,
      clientSecret: input.clientSecret || previous?.clientSecret || '',
      scopes: input.scopes.trim(),
    };
    if (index >= 0) providers[index] = next;
    else providers.push(next);
    await this.write(providers);
    return this.list();
  }

  async remove(id: string) {
    const providers = (await this.read()).filter((provider) => provider.id !== id);
    await this.write(providers);
    return this.list();
  }

  private async read(): Promise<OAuthAdminProvider[]> {
    return this.parse(await this.settings.getSecret('oauth.providers'));
  }

  private parse(raw: string): OAuthAdminProvider[] {
    if (!raw) return [];
    try {
      const value = JSON.parse(raw);
      return Array.isArray(value) ? value.filter((item) => item && typeof item.id === 'string') : [];
    } catch {
      return [];
    }
  }

  private async write(providers: OAuthAdminProvider[]) {
    await this.settings.updateAll(
      { 'oauth.providers': JSON.stringify(providers) },
      [],
      'admin',
    );
  }
}
