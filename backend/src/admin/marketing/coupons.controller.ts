import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { RequireAllPermissions, RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { sendCsv } from '../../common/csv-response';
import { CouponService } from '../../marketing/coupon.service';
import { CouponListQueryDto, UpsertCouponDto } from '../dto/marketing.dto';

/**
 * 营销中心 · 优惠券 (B-64)。
 *
 * 权限: 读用 marketing.read, 写用 marketing.write —— 财务要能只读对账,
 * 但不能改券; 运营发券是日常动作。
 * 分权依据 docs/admin-prd.md §2.2: 财务能改钱, 运营能发券, 两者不可合并。
 * 发券直接减少收入, 但与退款不同 —— 退款是"退已有钱", 发券是"决定卖给谁多少钱",
 * 后者属运营定价决策。
 */
@Controller('admin/coupons')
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
  @Get('export')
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
    sendCsv(res, 'coupons', csv);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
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

  @Patch(':id')
  @RequirePermission(PERMISSIONS.marketingWrite)
  update(@Param('id') id: string, @Body() dto: UpsertCouponDto) {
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
  @Patch(':id/toggle')
  @RequirePermission(PERMISSIONS.marketingWrite)
  toggle(@Param('id') id: string) {
    return this.coupons.disableCoupon(id);
  }

  /** 只允许删除没有关联订单的券；有订单时改为停用 */
  @Delete(':id')
  @RequirePermission(PERMISSIONS.marketingWrite)
  remove(@Param('id') id: string) {
    return this.coupons.deleteCoupon(id);
  }
}
