/** C 端营销接口入参 DTO。配置类能力全部留在 admin 端。 */
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

/** 邀请链接带参: /?inv=CODE */
export class InviteBindDto {
  @IsString()
  @MaxLength(24)
  inviteCode!: string;
}

/** 结算试算入参。商品明细以服务端为准, 这里只传 id 与数量 */
export class QuoteDto {
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  productIds!: string[];

  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  @Min(1, { each: true })
  quantities!: number[];

  @IsOptional()
  @IsString()
  @MaxLength(24)
  couponCode?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  campaignIds?: string[];
}

/** 邀请列表分页参数。上限与 service 端收敛值一致 (take 最大 100) */
export class InviteListQueryDto {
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
