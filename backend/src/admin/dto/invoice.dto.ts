import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { Transform } from "class-transformer";

export class RejectInvoiceDto {
  @IsString()
  @IsNotEmpty({ message: "请填写驳回原因" })
  @MaxLength(300)
  reason!: string;
}

export class RedFlushInvoiceDto {
  @IsString()
  @IsNotEmpty({ message: "请填写冲红原因" })
  @MaxLength(300)
  reason!: string;
}

/** 发票列表查询。列表与导出共用 status/keyword 两个筛选, 口径一致 */
export class AdminInvoiceListQueryDto {
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() keyword?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: "limit 必须是整数" })
  @Min(1, { message: "limit 最小为 1" })
  @Max(200, { message: "limit 最大为 200" })
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: "offset 必须是整数" })
  @Min(0, { message: "offset 不能为负" })
  offset?: number;
}
