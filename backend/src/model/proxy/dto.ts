/** 自定义中转入参 DTO。 */
import { Allow, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

/** 用自定义地址拉取上游模型目录的入参 */
export class CustomCatalogDto {
  /** 上游 Base URL（不含 `/models`） */
  @IsString() @MaxLength(2048) baseUrl: string;
  /** 上游密钥（只在本次请求内使用，不落库、不写日志） */
  @IsString() @MaxLength(512) apiKey: string;
  /** 目录形态：openai = `GET {base}/models`；gemini = `GET {base}/v1beta/models` */
  @IsOptional() @IsIn(['openai', 'gemini']) apiFormat?: string;
  /** 附加出站头（与渠道配置同构：`[{name,value}]`） */
  @IsOptional() @Allow() headers?: unknown;
}
