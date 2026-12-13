import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class OAuthProviderConfigDto {
  @IsString()
  @MaxLength(80)
  id!: string;

  @IsString()
  @MaxLength(120)
  name!: string;

  @IsIn(['google', 'github', 'feishu', 'wechat', 'oidc'])
  type!: 'google' | 'github' | 'feishu' | 'wechat' | 'oidc';

  @IsBoolean()
  enabled!: boolean;

  @IsString()
  @MaxLength(1000)
  clientId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  clientSecret?: string;

  @IsString()
  @MaxLength(1000)
  redirectUri!: string;

  @IsString()
  @MaxLength(1000)
  authorizationEndpoint!: string;

  @IsString()
  @MaxLength(1000)
  tokenEndpoint!: string;

  @IsString()
  @MaxLength(1000)
  userinfoEndpoint!: string;

  @IsString()
  @MaxLength(500)
  scopes!: string;
}
