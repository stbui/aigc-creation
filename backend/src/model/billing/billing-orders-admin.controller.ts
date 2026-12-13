/**
 * 后台生成账单接口（/api/v1/admin/billing-orders）。
 *
 *   · `GET  /admin/billing-orders`              生成账单列表（筛选：状态 / 用户 / 任务 / 模型 / 渠道 / 分组 / 时间）
 *   · `GET  /admin/billing-orders/:id`          账单详情
 *   · `POST /admin/billing-orders/:id/resolve`  人工核对（settle | refund，高危）
 *   · `POST /admin/billing-orders/batch-resolve` 批量核对
 *
 * 调用记录端点见 api-logs-admin.controller.ts。
 */

import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AdminUser, RequirePermission } from '../../admin/admin.decorator';
import type { AdminUser as AdminUserContext } from '../../admin/admin.decorator';
import { PERMISSIONS } from '../../admin/permissions';
import { BillingAdminService } from './billing-admin.service';
import {
  BillingBatchResolveBodyDto,
  BillingOrderListQueryDto,
  BillingResolveBodyDto,
} from './dto/billing-admin.dto';

@Controller('admin/billing-orders')
export class AdminBillingOrdersController {
  constructor(private readonly billing: BillingAdminService) {}

  @Get()
  @RequirePermission(PERMISSIONS.billingOrderRead)
  list(@Query() query: BillingOrderListQueryDto) {
    return this.billing.listOrders(query);
  }

  @Get(':id')
  @RequirePermission(PERMISSIONS.billingOrderRead)
  get(@Param('id') id: string) {
    return this.billing.getOrder(id);
  }

  /**
   * 高危动作：需要明确处置结果与原因。
   * 金额口径完全由 `BillingService.resolve` 决定。
   */
  @Post(':id/resolve')
  @RequirePermission(PERMISSIONS.billingOrderResolve)
  resolve(
    @Param('id') id: string,
    @Body() body: BillingResolveBodyDto,
    @AdminUser() user: AdminUserContext,
  ) {
    return this.billing.resolveOrder(id, body?.action, user?.id ?? '', body?.reason);
  }

  /**
   * 批量核对：一次处理多张待核对账单。
   *
   * 逐条独立处置 —— 一张失败不影响其余：批量场景常常是「同一批挂账」，
   * 其中一两条状态已经变了就整批重试会很烦。返回每条的结果，失败原因逐条可读。
   */
  @Post('batch-resolve')
  @RequirePermission(PERMISSIONS.billingOrderResolve)
  async batchResolve(
    @Body() body: BillingBatchResolveBodyDto,
    @AdminUser() user: AdminUserContext,
  ) {
    const ids = String(body?.ids ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== '');
    return this.billing.batchResolveOrders(ids, body?.action, user?.id ?? '', body?.reason);
  }
}
