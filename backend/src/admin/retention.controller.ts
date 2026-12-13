import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { RequirePermission } from './admin.decorator';
import { PERMISSIONS } from './permissions';
import { AdminRetentionService } from './retention.service';
import {
  RetentionCleanupDto,
  RetentionLogsQueryDto,
  RetentionPreviewQueryDto,
} from './dto/retention.dto';

/** 保留期清理：目标枚举与清理动作都在 AdminRetentionService */
@Controller('admin/retention')
export class AdminRetentionController {
  constructor(private readonly retention: AdminRetentionService) {}

  /** 可清理目标 + 当前数据量（含按默认天数的预估删除量） */
  @Get('targets')
  @RequirePermission(PERMISSIONS.backupRead)
  targets() {
    return this.retention.targets();
  }

  /** 确认清理前按用户当前天数重新估算，避免拿页面上过期数字做不可逆操作 */
  @Get('preview')
  @RequirePermission(PERMISSIONS.backupRead)
  preview(@Query() query: RetentionPreviewQueryDto) {
    return this.retention.preview(query.target, query.retentionDays);
  }

  /** 清理历史记录 */
  @Get('logs')
  @RequirePermission(PERMISSIONS.backupRead)
  logs(@Query() query: RetentionLogsQueryDto) {
    return this.retention.logs(query.pageSize);
  }

  /** 触发清理 */
  @Post('cleanup')
  @RequirePermission(PERMISSIONS.backupRun)
  cleanup(@Body() dto: RetentionCleanupDto) {
    return this.retention.cleanup(dto.target, dto.retentionDays);
  }
}
