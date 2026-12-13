import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { CheckinService } from '../../marketing/checkin.service';
import { CheckinListQueryDto, UpdateCheckinRuleDto } from '../dto/marketing.dto';

/** 营销中心 · 签到规则 (B-67)。 */
@Controller('admin/checkin')
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminCheckinController {
  constructor(private readonly checkin: CheckinService) {}

  @Get('rules')
  getRules() {
    return this.checkin.getCheckinRule();
  }

  @Put('rules')
  @RequirePermission(PERMISSIONS.marketingWrite)
  updateRules(@Body() dto: UpdateCheckinRuleDto) {
    return this.checkin.updateCheckinRule({
      baseCredits: dto.baseCredits,
      bonusRules: dto.bonusRules.map((b) => ({ day: b.day, bonus: b.bonus })),
      maxStreak: dto.maxStreak,
      dailyCap: dto.dailyCap,
      enabled: dto.enabled,
    });
  }

  @Get()
  list(@Query() query: CheckinListQueryDto) {
    return this.checkin.listCheckins({
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
      userId: query.userId,
      email: query.email,
      from: query.from,
      to: query.to,
    });
  }
}
