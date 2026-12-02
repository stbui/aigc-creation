import { OAuthProvider, OAuthProfile, OAuthTokenSet } from './oauth.types';
import { getJson, postForm } from './oauth-http';

/**
 * 标准 OAuth2 Authorization Code provider 基类。
 *
 * Google / GitHub / 自配的通用 OIDC provider 都只差端点和 profile 映射，
 * 因此一个基类即可覆盖。token 请求统一走 POST form，userinfo 统一走
 * `Authorization: Bearer <accessToken>`。
 */

export interface StandardOAuth2Config {
  id: string;
  name: string;
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  scopes: string[];
}

abstract class StandardOAuth2Provider implements OAuthProvider {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly scopes: string[];

  protected constructor(private readonly config: StandardOAuth2Config) {
    this.id = config.id;
    this.name = config.name;
    this.scopes = config.scopes;
    this.enabled = config.enabled && Boolean(
      config.clientId.trim() &&
      config.clientSecret.trim() &&
      config.redirectUri.trim() &&
      config.authorizationEndpoint.trim() &&
      config.tokenEndpoint.trim() &&
      config.userinfoEndpoint.trim(),
    );
  }

  buildAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope: this.scopes.join(' '),
      state,
    });
    return `${this.config.authorizationEndpoint}?${params.toString()}`;
  }

  async exchange(code: string): Promise<OAuthTokenSet> {
    const data = await postForm(this.config.tokenEndpoint, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.redirectUri,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });
    return {
      accessToken: data.access_token ?? '',
      refreshToken: data.refresh_token,
      idToken: data.id_token,
      expiresIn: data.expires_in ? Number(data.expires_in) : undefined,
      scope: data.scope,
    };
  }

  async fetchProfile(tokens: OAuthTokenSet): Promise<OAuthProfile> {
    if (!tokens.accessToken) throw new Error(`${this.name} 未返回 access_token`);
    const json = await getJson(this.config.userinfoEndpoint, tokens.accessToken);
    return this.mapProfile(json);
  }

  protected abstract mapProfile(json: Record<string, any>): OAuthProfile;
}

class GoogleOAuthProvider extends StandardOAuth2Provider {
  constructor(config: StandardOAuth2Config) {
    super(config);
  }

  protected mapProfile(json: Record<string, any>): OAuthProfile {
    return {
      provider: this.id,
      subject: String(json.sub ?? ''),
      email: json.email ? String(json.email).toLowerCase() : null,
      emailVerified: json.email_verified === true,
      name: json.name ? String(json.name) : null,
      avatarUrl: json.picture ? String(json.picture) : null,
    };
  }
}

class GitHubOAuthProvider extends StandardOAuth2Provider {
  constructor(config: StandardOAuth2Config) {
    super(config);
  }

  async fetchProfile(tokens: OAuthTokenSet): Promise<OAuthProfile> {
    if (!tokens.accessToken) throw new Error('GitHub 未返回 access_token');
    const user = await getJson('https://api.github.com/user', tokens.accessToken);
    let email = user.email ? String(user.email).toLowerCase() : null;
    let emailVerified = Boolean(email);

    if (!email) {
      const emails = (await getJson('https://api.github.com/user/emails', tokens.accessToken)) as Array<Record<string, any>>;
      const primary = emails.find((item) => item.primary === true);
      if (primary?.verified === true && primary.email) {
        email = String(primary.email).toLowerCase();
        emailVerified = true;
      }
    }

    return {
      provider: this.id,
      subject: String(user.id ?? ''),
      email,
      emailVerified,
      name: user.name ? String(user.name) : user.login ? String(user.login) : null,
      avatarUrl: user.avatar_url ? String(user.avatar_url) : null,
    };
  }

  protected mapProfile(_json: Record<string, any>): OAuthProfile {
    throw new Error('GitHub provider 使用独立 fetchProfile 实现');
  }
}

class GenericOAuthProvider extends StandardOAuth2Provider {
  constructor(config: StandardOAuth2Config) {
    super(config);
  }

  protected mapProfile(json: Record<string, any>): OAuthProfile {
    return {
      provider: this.id,
      subject: String(json.sub ?? ''),
      email: json.email ? String(json.email).toLowerCase() : null,
      // 通用 OIDC 若无 email_verified 字段，视为未确权（有字段且为 true 才可信）
      emailVerified: json.email_verified === true,
      name: json.name ? String(json.name) : json.preferred_username ? String(json.preferred_username) : null,
      avatarUrl: json.picture ? String(json.picture) : null,
    };
  }
}

export interface OAuthProviderSettings {
  id: string;
  type: 'google' | 'github' | 'oidc';
  enabled: boolean;
  name: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  userinfoEndpoint?: string;
  scopes: string[];
}

/** 从后台服务商列表构造所有 provider；不读取环境变量。 */
export function buildOAuthProviders(settings: OAuthProviderSettings[]): OAuthProvider[] {
  return settings.map((config) => {
    const common = {
      id: config.id,
      name: config.name,
      enabled: config.enabled,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: config.redirectUri,
      authorizationEndpoint: config.authorizationEndpoint || '',
      tokenEndpoint: config.tokenEndpoint || '',
      userinfoEndpoint: config.userinfoEndpoint || '',
      scopes: config.scopes,
    };
    if (config.type === 'github') {
      return new GitHubOAuthProvider({
        ...common,
        authorizationEndpoint: config.authorizationEndpoint || 'https://github.com/login/oauth/authorize',
        tokenEndpoint: config.tokenEndpoint || 'https://github.com/login/oauth/access_token',
        userinfoEndpoint: 'https://api.github.com/user',
      });
    }
    if (config.type === 'google') {
      return new GoogleOAuthProvider({
        ...common,
        authorizationEndpoint: config.authorizationEndpoint || 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenEndpoint: config.tokenEndpoint || 'https://oauth2.googleapis.com/token',
        userinfoEndpoint: config.userinfoEndpoint || 'https://openidconnect.googleapis.com/v1/userinfo',
      });
    }
    return new GenericOAuthProvider(common);
  });
}
