/** C 端任务列表入参 DTO。上限与 service 端收敛值一致。 */
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

/** 任务分页列表查询参数。上限 100 与 service 端收敛值一致 */
export class TaskPageQueryDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @IsString()
  capability?: string;

  /** '1' / 'true' 时过滤失败与已取消任务 */
  @IsOptional()
  @IsString()
  excludeFailed?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'limit 必须是整数' })
  @Min(1, { message: 'limit 最小为 1' })
  @Max(100, { message: 'limit 最大为 100' })
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'offset 必须是整数' })
  @Min(0, { message: 'offset 不能为负' })
  offset?: number;
}

/**
 * 旧版任务列表查询参数。
 *
 * 数组形状保持不变（存量脚本与外部调用方按数组解析），但查询必须有上限：
 * 不分页时任务攒到几千条会把整行历史连同素材一起取回并签名。
 * 上限与 `/tasks/page` 一致，需要 `total` 的调用方走分页接口。
 */
export class TaskListQueryDto {
  @IsOptional()
  @IsString()
  projectId?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'limit 必须是整数' })
  @Min(1, { message: 'limit 最小为 1' })
  @Max(100, { message: 'limit 最大为 100' })
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'offset 必须是整数' })
  @Min(0, { message: 'offset 不能为负' })
  offset?: number;
}
