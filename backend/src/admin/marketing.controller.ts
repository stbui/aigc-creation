import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";
import { RequireAllPermissions, RequirePermission } from "./admin.decorator";
import { sendCsv } from "../common/csv-response";
import { CampaignService } from "../marketing/campaign.service";
import { CheckinService } from "../marketing/checkin.service";
import { CouponService } from "../marketing/coupon.service";
import { InviteService } from "../marketing/invite.service";
import { PERMISSIONS } from "./permissions";
import { PageQueryDto } from "./dto/page-query.dto";
import {
  CouponListQueryDto,
  CampaignListQueryDto,
  UpdateCheckinRuleDto,
  UpdateInviteRuleDto,
  UpsertCampaignDto,
  UpsertCouponDto,
  IsValidISODate,
} from "./dto/marketing.dto";

/** 邀请关系列表查询 */
class InviteListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(16)
  rewardStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  keyword?: string;

  @IsOptional()
  @IsValidISODate({ message: "开始日期格式非法" })
  from?: string;

  @IsOptional()
  @IsValidISODate({ message: "结束日期格式非法" })
  to?: string;
}

/** 签到记录列表查询 */
class CheckinListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  userId?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsValidISODate({ message: "开始日期格式非法" })
  from?: string;

  @IsOptional()
  @IsValidISODate({ message: "结束日期格式非法" })
  to?: string;
}

/**
 * 营销中心 · 优惠券 (B-64)。
 *
 * 权限: 读用 marketing.read, 写用 marketing.write —— 财务要能只读对账,
 * 但不能改券; 运营发券是日常动作。
 * 分权依据 docs/admin-prd.md §2.2: 财务能改钱, 运营能发券, 两者不可合并。
 * 发券直接减少收入, 但与退款不同 —— 退款是"退已有钱", 发券是"决定卖给谁多少钱",
 * 后者属运营定价决策。
 */
@Controller("admin/coupons")
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminCouponsController {
  constructor(private readonly coupons: CouponService) {}

  @Get()
  list(@Query() query: CouponListQueryDto) {
    return this.coupons.listCoupons({
      page: query.page,
      pageSize: query.pageSize,
      type: query.type,
      status: query.status,
      keyword: query.keyword,
      code: query.code,
      name: query.name,
      from: query.from,
      to: query.to,
    });
  }

  /**
   * 导出优惠券 (CSV)。路由必须声明在 `:id` 之前，否则 `export` 会被当成券 id。
   * 导出即把用户数据带出系统，使用独立的 `data.export` 权限点；筛选口径与列表一致。
   */
  @Get("export")
  @RequireAllPermissions(PERMISSIONS.marketingRead, PERMISSIONS.dataExport)
  async export(@Res() res: Response, @Query() query: CouponListQueryDto) {
    const csv = await this.coupons.exportCsvForAdmin({
      type: query.type,
      status: query.status,
      keyword: query.keyword,
      code: query.code,
      name: query.name,
      from: query.from,
      to: query.to,
    });
    sendCsv(res, "coupons", csv);
  }

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.coupons.getCoupon(id);
  }

  @Post()
  @RequirePermission(PERMISSIONS.marketingWrite)
  create(@Body() dto: UpsertCouponDto) {
    // DTO → 领域入参显式映射: DTO 实例不流入 service
    return this.coupons.createCoupon({
      code: dto.code,
      name: dto.name,
      type: dto.type,
      value: dto.value,
      thresholdCents: dto.thresholdCents,
      scope: dto.scope,
      productIds: dto.productIds,
      totalCount: dto.totalCount,
      perUserLimit: dto.perUserLimit,
      validFrom: dto.validFrom,
      validTo: dto.validTo,
      status: dto.status,
    });
  }

  @Patch(":id")
  @RequirePermission(PERMISSIONS.marketingWrite)
  update(@Param("id") id: string, @Body() dto: UpsertCouponDto) {
    return this.coupons.updateCoupon(id, {
      code: dto.code,
      name: dto.name,
      type: dto.type,
      value: dto.value,
      thresholdCents: dto.thresholdCents,
      scope: dto.scope,
      productIds: dto.productIds,
      totalCount: dto.totalCount,
      perUserLimit: dto.perUserLimit,
      validFrom: dto.validFrom,
      validTo: dto.validTo,
      status: dto.status,
    });
  }

  /** 启停切换。停用不影响已核销订单 */
  @Patch(":id/toggle")
  @RequirePermission(PERMISSIONS.marketingWrite)
  toggle(@Param("id") id: string) {
    return this.coupons.disableCoupon(id);
  }

  /** 只允许删除没有关联订单的券；有订单时改为停用 */
  @Delete(":id")
  @RequirePermission(PERMISSIONS.marketingWrite)
  remove(@Param("id") id: string) {
    return this.coupons.deleteCoupon(id);
  }
}

/**
 * 营销中心 · 限时活动 (B-65)。
 */
@Controller("admin/campaigns")
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminCampaignsController {
  constructor(private readonly campaigns: CampaignService) {}

  @Get()
  list(@Query() query: CampaignListQueryDto) {
    return this.campaigns.listCampaigns({
      page: query.page,
      pageSize: query.pageSize,
      type: query.type,
      status: query.status,
      effective: query.effective,
      keyword: query.keyword,
      from: query.from,
      to: query.to,
    });
  }

  /** 导出限时活动 (CSV)。必须声明在 `:id` 之前，筛选口径与列表一致。 */
  @Get("export")
  @RequireAllPermissions(PERMISSIONS.marketingRead, PERMISSIONS.dataExport)
  async export(@Res() res: Response, @Query() query: CampaignListQueryDto) {
    const csv = await this.campaigns.exportCsvForAdmin({
      type: query.type,
      status: query.status,
      effective: query.effective,
      keyword: query.keyword,
      from: query.from,
      to: query.to,
    });
    sendCsv(res, "campaigns", csv);
  }

  @Post()
  @RequirePermission(PERMISSIONS.marketingWrite)
  create(@Body() dto: UpsertCampaignDto) {
    return this.campaigns.createCampaign(this.campaignInput(dto));
  }

  @Patch(":id")
  @RequirePermission(PERMISSIONS.marketingWrite)
  update(@Param("id") id: string, @Body() dto: UpsertCampaignDto) {
    return this.campaigns.updateCampaign(id, this.campaignInput(dto));
  }

  /** payload 逐字段投影: 嵌套 DTO 实例不流入 service */
  private campaignInput(dto: UpsertCampaignDto) {
    return {
      name: dto.name,
      type: dto.type,
      payload: dto.payload
        ? {
            productId: dto.payload.productId,
            priceCents: dto.payload.priceCents,
            capabilityIds: dto.payload.capabilityIds,
            title: dto.payload.title,
            body: dto.payload.body,
            ctaText: dto.payload.ctaText,
            ctaUrl: dto.payload.ctaUrl,
          }
        : undefined,
      startAt: dto.startAt,
      endAt: dto.endAt,
      status: dto.status,
      onlyNewUsers: dto.onlyNewUsers,
    };
  }

  @Patch(":id/toggle")
  @RequirePermission(PERMISSIONS.marketingWrite)
  toggle(@Param("id") id: string) {
    return this.campaigns.toggleCampaign(id);
  }

  @Delete(":id")
  @RequirePermission(PERMISSIONS.marketingWrite)
  remove(@Param("id") id: string) {
    return this.campaigns.deleteCampaign(id);
  }
}

/**
 * 营销中心 · 邀请分销与签到规则 (B-66 / B-67)。
 *
 * 规则写入与关系管理合并在一个控制器: 两者共用 invite/checkin 语境,
 * 拆两个控制器会让"邀请中心"这个运营心智模型在前端也被拆散。
 *
 * ⚠ **发放动作单独要求 credit.adjust**: 手动补发邀请奖励 = 直接给人发积分,
 * 与后台调整积分同性质, 走财务的权限点而非运营的营销权限点。
 */
@Controller("admin/invites")
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminInvitesController {
  constructor(private readonly invites: InviteService) {}

  @Get("rules")
  getRules() {
    return this.invites.getInviteRule();
  }

  @Put("rules")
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
  @Post(":id/grant")
  @RequirePermission(PERMISSIONS.creditAdjust)
  grant(@Param("id") id: string) {
    return this.invites.grantInviteRewardById(id);
  }
}

@Controller("admin/checkin")
@RequirePermission(PERMISSIONS.marketingRead)
export class AdminCheckinController {
  constructor(private readonly checkin: CheckinService) {}

  @Get("rules")
  getRules() {
    return this.checkin.getCheckinRule();
  }

  @Put("rules")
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
