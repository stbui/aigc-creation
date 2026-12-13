/** C 端积分接口入参 DTO。上限与 service 端收敛值一致。 */
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreditLedgerQueryDto {
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'limit 必须是整数' })
  @Min(1, { message: 'limit 最小为 1' })
  @Max(200, { message: 'limit 最大为 200' })
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: 'offset 必须是整数' })
  @Min(0, { message: 'offset 不能为负' })
  offset?: number;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsIn(['income', 'expense'], { message: 'direction 取值非法' })
  direction?: 'income' | 'expense';

  @IsOptional()
  @IsString()
  businessType?: string;

  /** 日期范围按上海自然日解释，包含 from / to 两端。 */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from 必须是 YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to 必须是 YYYY-MM-DD' })
  to?: string;
}

/**
 * 批次查询参数。
 *
 * 保持原 `include !== 'false'` 的宽松语义：只有字面量 'false' 才排除过期批次，
 * 其余（缺省 / 'true' / 任意值）都包含。这里用 @Transform 把容错收敛在 DTO 层，
 * Controller 不再内联解析字符串；service 仍只收 boolean，签名与行为都不变。
 */
export class CreditLotsQueryDto {
  @IsOptional()
  @Transform(({ value }) => value !== 'false')
  @IsBoolean()
  includeExpired?: boolean;
}
