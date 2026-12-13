import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { RequirePermission } from './admin.decorator';
import { AdminMembershipPlansService } from './membership-plans.service';
import { PERMISSIONS } from './permissions';
import {
  CreateMembershipPlanDto,
  PlanStatusDto,
  UpdateMembershipPlanDto,
} from './dto/membership-plans.dto';

/** 会员套餐管理：C 端价目表的唯一写入入口 */
@Controller('admin/membership-plans')
export class AdminMembershipPlansController {
  constructor(private readonly plans: AdminMembershipPlansService) {}

  @Get()
  @RequirePermission(PERMISSIONS.productRead)
  list() {
    return this.plans.list();
  }

  @Post()
  @RequirePermission(PERMISSIONS.productWrite)
  create(@Body() dto: CreateMembershipPlanDto) {
    return this.plans.create({
      code: dto.code,
      name: dto.name,
      description: dto.description,
      priceCents: dto.priceCents,
      durationDays: dto.durationDays,
      monthlyCredits: dto.monthlyCredits,
      perks: dto.perks
        ? {
            fastChannel: dto.perks.fastChannel,
            maxConcurrent: dto.perks.maxConcurrent,
            addonDiscountBps: dto.perks.addonDiscountBps,
          }
        : undefined,
      status: dto.status,
      sortOrder: dto.sortOrder,
      userGroupCode: dto.userGroupCode,
    });
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.productWrite)
  update(@Param('id') id: string, @Body() dto: UpdateMembershipPlanDto) {
    return this.plans.update(id, {
      name: dto.name,
      description: dto.description,
      priceCents: dto.priceCents,
      durationDays: dto.durationDays,
      monthlyCredits: dto.monthlyCredits,
      perks: dto.perks
        ? {
            fastChannel: dto.perks.fastChannel,
            maxConcurrent: dto.perks.maxConcurrent,
            addonDiscountBps: dto.perks.addonDiscountBps,
          }
        : undefined,
      sortOrder: dto.sortOrder,
      userGroupCode: dto.userGroupCode,
    });
  }

  @Patch(':id/status')
  @RequirePermission(PERMISSIONS.productWrite)
  setStatus(@Param('id') id: string, @Body() dto: PlanStatusDto) {
    return this.plans.setStatus(id, { status: dto.status });
  }

  @Delete(':id')
  @RequirePermission(PERMISSIONS.productWrite)
  remove(@Param('id') id: string) {
    return this.plans.remove(id);
  }
}
