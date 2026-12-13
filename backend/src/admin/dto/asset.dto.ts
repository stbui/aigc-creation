import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { STORAGE_BACKENDS, type StorageBackend } from '../../storage/storage.contract';
import { PageQueryDto } from '../../common/dto/page-query.dto';

/**
 * 素材/项目列表查询。
 *
 * ⚠ 必须用真正的 DTO 而不是 `Record<string, unknown>`:
 *   全局 ValidationPipe 配了 transform:true, 负责把 query string 转成 number。
 *   若走 Record<string, unknown>, pageSize 会保持字符串 "20" 直接透传给
 *   Prisma, 报 `take: Invalid value. Expected Int, provided String` —— 500。
 */
export class AssetListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  keyword?: string;

  @IsOptional()
  @IsIn(['original', 'generated'])
  kind?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  capability?: string;

  @IsOptional()
  @IsIn(['visible', 'hidden'])
  status?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;

  /** 按用户邮箱筛；与素材列表「用户」列展示口径一致，运营可直接粘贴邮箱 */
  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsIn(STORAGE_BACKENDS)
  backend?: StorageBackend;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : new Date(value)))
  from?: Date;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : new Date(value)))
  to?: Date;
}

/** 下架/恢复 */
export class AssetStatusDto {
  @IsIn(["visible", "hidden"], { message: "status 取值非法" })
  status!: "visible" | "hidden";
}

/** 批量下架 */
export class AssetBatchStatusDto {
  @IsArray()
  @ArrayMaxSize(100, { message: "单次批量最多 100 条" })
  @IsString({ each: true })
  ids!: string[];
  @IsIn(["visible", "hidden"])
  status!: "visible" | "hidden";
}

/** 批量动作 */
export class AssetBatchDto {
  @IsArray()
  @ArrayMaxSize(100, { message: "单次批量最多 100 条" })
  @IsString({ each: true })
  ids!: string[];

  @IsIn(["hide", "show", "delete"], {
    message: "action 只能是 hide / show / delete",
  })
  action!: "hide" | "show" | "delete";
}
