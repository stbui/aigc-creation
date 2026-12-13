import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { InviteService } from '../../marketing/invite.service';
import { InviteListQueryDto, UpdateInviteRuleDto } from '../dto/marketing.dto';

/**
 * 营销中心 · 邀请分销 (B-66)。
 *
 * 规则写入与关系管理合并在一个控制器: 两者共用 invite 语境,
 * 拆两个控制器会让"邀请中心"这个运营心智模型在前端也被拆散。
 *
 * ⚠ **发放动作单独要求 credit.adjust**: 手动补发邀请奖励 = 直接给人发积分,
 * 与后台调整积分同性质, 走财务的权限点而非运营的营销权限点。
 */
@Controller('admin/invites')
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminInvitesController {
  constructor(private readonly invites: InviteService) {}

  @Get('rules')
  getRules() {
    return this.invites.getInviteRule();
  }

  @Put('rules')
  @RequirePermission(PERMISSIONS.marketingWrite)
  updateRules(@Body() dto: UpdateInviteRuleDto) {
    return this.invites.updateInviteRule({
      inviterCredits: dto.inviterCredits,
      inviteeCredits: dto.inviteeCredits,
      triggerOn: dto.triggerOn,
      valid: dto.valid,
    });
  }

  @Get()
  list(@Query() query: InviteListQueryDto) {
    return this.invites.listInvites({
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
      rewardStatus: query.rewardStatus,
      keyword: query.keyword,
      from: query.from,
      to: query.to,
    });
  }

  /**
   * 手动补发邀请奖励。
   *
   * 权限点换成 credit.adjust —— 这条路径直接改用户积分余额。
   */
  @Post(':id/grant')
  @RequirePermission(PERMISSIONS.creditAdjust)
  grant(@Param('id') id: string) {
    return this.invites.grantInviteRewardById(id);
  }
}
