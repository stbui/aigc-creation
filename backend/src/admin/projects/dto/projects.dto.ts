import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PageQueryDto } from '../../../common/dto/page-query.dto';

export class ProjectListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  keyword?: string;

  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : new Date(value)))
  from?: Date;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : new Date(value)))
  to?: Date;

  @IsOptional()
  @IsString()
  ownerId?: string;
}

export class CreateAdminProjectDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: '项目名称不能为空' })
  @MaxLength(80, { message: '项目名称不能超过 80 个字符' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: '请选择所属用户' })
  ownerId!: string;
}

export class UpdateAdminProjectDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: '项目名称不能为空' })
  @MaxLength(80, { message: '项目名称不能超过 80 个字符' })
  name!: string;
}

export class ProjectBatchDto {
  @IsArray()
  @ArrayMaxSize(100, { message: '单次批量最多 100 条' })
  @IsString({ each: true })
  ids!: string[];

  @IsIn(['delete'], { message: 'action 只能是 delete' })
  action!: 'delete';
}
