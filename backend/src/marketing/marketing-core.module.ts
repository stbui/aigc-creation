import { Module } from '@nestjs/common';
import { CreditsModule } from '../credits/credits.module';
import { MembershipModule } from '../membership/membership.module';
import { CampaignService } from './campaign.service';
import { CheckinService } from './checkin.service';
import { CouponService } from './coupon.service';
import { DiscountService } from './discount.service';
import { InviteService } from './invite.service';

/**
 * 营销核心模块 —— 只提供领域服务, 不挂任何控制器。
 *
 * **存在的理由是打破依赖环**, 不是为了分层好看:
 *
 *   AdminModule ──> OrdersModule ──> DiscountService
 *        ^                                │
 *        └────────────────────────────────┘
 *
 * 若把营销服务注册在 AdminModule, 上面的环就会形成 (NestJS 下
 * require 时拿到 undefined 的 provider, 表现为运行时 undefined 注入而非编译错误,
 * 是最难查的一类缺陷)。
 *
 * 职责划分（按数据流与判定职责切）:
 *   CouponService   —— 券规则判定 / 券 CRUD / 券核销写
 *   CampaignService —— 活动 CRUD / 活动生效查询 / 限时价优惠计算
 *   DiscountService —— 把「会员折扣 → 券 vs 活动取更优」编排成唯一一条链路
 *   InviteService   —— 邀请码 / 绑定 / 奖励发放幂等
 *   CheckinService  —— 签到规则 / 连签计算 / 签到发分
 *
 * 券与活动不互相依赖：两者只在 DiscountService 里被比较。
 * 这样任何一侧的规则变动都不会让另一侧的测试一起变红。
 */
@Module({
  imports: [CreditsModule, MembershipModule],
  providers: [CouponService, CampaignService, DiscountService, InviteService, CheckinService],
  exports: [CouponService, CampaignService, DiscountService, InviteService, CheckinService],
})
export class MarketingCoreModule {}
