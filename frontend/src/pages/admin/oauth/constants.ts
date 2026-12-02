/** OAuth 服务商表单的协议选项。 */
export const OAUTH_TYPE_OPTIONS = [
  { value: 'oidc', label: 'OAuth 2.0 / OIDC' },
  { value: 'google', label: 'Google' },
  { value: 'github', label: 'GitHub' },
] as const;
