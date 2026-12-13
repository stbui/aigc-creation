import { Type } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

/** 平台概览时间窗。白名单化, 避免任意大值拖垮聚合 */
export class OverviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsIn([7, 30, 90], { message: 'days 只支持 7 / 30 / 90' })
  days?: number;
}
