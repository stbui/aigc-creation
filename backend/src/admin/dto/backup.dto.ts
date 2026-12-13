import { IsInt, Max, Min } from 'class-validator';

/** 保留份数清理 */
export class PruneBackupDto {
  @IsInt()
  @Min(1)
  @Max(100)
  keepCount!: number;
}
