/** OAuth 服务商表单的协议选项。 */
export const OAUTH_TYPE_OPTIONS = [
  { value: 'oidc', label: 'OAuth 2.0 / OIDC' },
  { value: 'google', label: 'Google' },
  { value: 'github', label: 'GitHub' },
  { value: 'feishu', label: '飞书' },
  { value: 'wechat', label: '微信开放平台' },
] as const;

export const OAUTH_TYPE_LABELS: Record<string, string> = {
  google: 'Google OAuth',
  github: 'GitHub OAuth',
  feishu: '飞书开放平台',
  wechat: '微信开放平台',
  oidc: '标准 OAuth 2.0 / OIDC',
};

export const OAUTH_PRESETS = [
  {
    id: 'github', name: 'GitHub', type: 'github' as const,
    authorizationEndpoint: 'https://github.com/login/oauth/authorize',
    tokenEndpoint: 'https://github.com/login/oauth/access_token',
    userinfoEndpoint: 'https://api.github.com/user', scopes: 'read:user,user:email',
  },
  {
    id: 'feishu', name: '飞书', type: 'feishu' as const,
    authorizationEndpoint: 'https://open.feishu.cn/open-apis/authen/v1/authorize',
    tokenEndpoint: 'https://open.feishu.cn/open-apis/authen/v1/access_token',
    userinfoEndpoint: 'https://open.feishu.cn/open-apis/authen/v1/user_info', scopes: '',
  },
  {
    id: 'wechat', name: '微信', type: 'wechat' as const,
    authorizationEndpoint: 'https://open.weixin.qq.com/connect/qrconnect',
    tokenEndpoint: 'https://api.weixin.qq.com/sns/oauth2/access_token',
    userinfoEndpoint: 'https://api.weixin.qq.com/sns/userinfo', scopes: 'snsapi_login',
  },
] as const;
