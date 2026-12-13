/** 后台用户分组入参 DTO。语义校验在 UserGroupAdminService。 */
import { Allow, IsArray, IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/** 分组写入入参（嵌套覆盖项整体透传，语义校验在 service） */
export class UserGroupWriteBodyDto {
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() badgeLabel?: string;
  @IsOptional() @IsString() badgeStyle?: string;
  @IsOptional() @IsInt() @Min(0) @Max(999_999) sortOrder?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1_000_000) ratioBasisPoints?: number;
  @IsOptional() @Allow() pointsPerUsdMicrocredits?: number | string;
  @IsOptional() @Allow() pointsPerCnyMicrocredits?: number | string;
  @IsOptional() @IsBoolean() allChannels?: boolean;
  @IsOptional() @IsArray() @IsString({ each: true }) channelIds?: string[];
  @IsOptional() @IsArray() @Allow() modelOverrides?: unknown[];
}
