import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { MembershipService } from './membership.service';
import { SubscribeDto } from './dto';

/**
 * C 端会员接口。
 *
 * ⚠ 守卫挂在**方法**上而不是类上：`plans` 必须公开免登录。类级
 * `@UseGuards` 会让访客拿不到价目，首页订阅区与结算页直接失败 ——
 * 而「没登录也要能看价目」是购买链路的第一环。
 */
@Controller('membership')
export class MembershipController {
  constructor(private readonly membership: MembershipService) {}

  /** 套餐列表。公开可读 —— 未登录也要能看价目 */
  @Get('plans')
  plans() {
    return this.membership.listPlans();
  }

  /**
   * 单个套餐（含已下架）。
   *
   * 续付会员订单时，套餐可能已从公开列表下架；订单仍在有效期内就应可支付。
   * 需要登录，避免把下架套餐当公开商品继续售卖。
   */
  @Get('plans/:id')
  @UseGuards(JwtAuthGuard)
  plan(@Param('id') id: string) {
    return this.membership.planById(id);
  }

  /** 我的会员详情 */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.membership.detailOf(user.id);
  }

  /** 开通/ 续期 */
  @Post('subscribe')
  @UseGuards(JwtAuthGuard)
  subscribe(@CurrentUser() user: AuthUser, @Body() dto: SubscribeDto) {
    return this.membership.subscribe({
      userId: user.id,
      planId: dto.planId,
      orderId: dto.orderId,
    });
  }

  /** 取消订阅。权益保留到当前周期结束 */
  @Post('cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@CurrentUser() user: AuthUser) {
    return this.membership.cancel(user.id);
  }
}
