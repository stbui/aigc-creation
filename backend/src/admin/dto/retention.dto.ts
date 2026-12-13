import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { RETENTION_TABLE_NAMES } from '../retention.service';

/** 手动清理 */
export class RetentionCleanupDto {
  @IsIn(RETENTION_TABLE_NAMES, { message: '不支持清理该目标' })
  target!: string;

  /** 保留天数。下限 7 —— 低于一周的日志连一次故障复盘都撑不过 */
  @IsInt()
  @Min(7, { message: '保留天数至少为 7 天' })
  @Max(3650)
  retentionDays!: number;
}

/** 按指定目标与天数重新预览影响范围 */
export class RetentionPreviewQueryDto {
  @IsIn(RETENTION_TABLE_NAMES, { message: '不支持预览该目标' })
  target!: string;

  @Type(() => Number)
  @IsInt()
  @Min(7, { message: '保留天数至少为 7 天' })
  @Max(3650)
  retentionDays!: number;
}

/** 清理历史记录分页。上限 200 与 service 端收敛值一致 */
export class RetentionLogsQueryDto {
  @Type(() => Number)
  @IsInt({ message: 'pageSize 必须是整数' })
  @Min(1, { message: 'pageSize 最小为 1' })
  @Max(200, { message: 'pageSize 最大为 200' })
  @IsOptional()
  pageSize?: number;
}
