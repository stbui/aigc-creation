import { Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  AdminUser,
  RequireAllPermissions,
  RequirePermission,
  type AdminUser as AdminUserType,
} from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { AdminPaymentsService } from './payment-admin.service';
import { PaymentOrderService } from '../../payments/payment-order.service';
import { sendCsv } from '../../common/csv-response';
import { PaymentOrderListQueryDto } from '../dto/payment-admin.dto';

/**
 * 后台「支付订单」—— 列表、详情、查单、关单、导出。
 *
 * 查单/关单用 `payment.operate`：它只推进渠道已经发生的事实，不能凭空造钱，
 * 因此不是高危权限。
 */
@Controller("admin/payments/orders")
export class AdminPaymentOrdersController {
  constructor(
    private readonly admin: AdminPaymentsService,
    private readonly orders: PaymentOrderService,
  ) {}

  @Get()
  @RequirePermission(PERMISSIONS.paymentRead)
  list(@Query() query: PaymentOrderListQueryDto) {
    return this.admin.orders({
      status: query.status,
      keyword: query.keyword,
      providerId: query.providerId,
      timeField: query.timeField,
      from: query.from,
      to: query.to,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  /** 支付订单导出 (CSV)。文件流直接写响应，不能走统一信封 */
  @Get("export.csv")
  @RequireAllPermissions(PERMISSIONS.paymentRead, PERMISSIONS.dataExport)
  async export(@Query() query: PaymentOrderListQueryDto, @Res() res: Response) {
    const csv = await this.admin.exportOrdersCsv({
      status: query.status,
      keyword: query.keyword,
      providerId: query.providerId,
      timeField: query.timeField,
      from: query.from,
      to: query.to,
      sort: query.sort,
    });
    sendCsv(res, "支付订单", csv);
  }

  @Get(":id")
  @RequirePermission(PERMISSIONS.paymentRead)
  detail(@Param("id") id: string) {
    return this.admin.orderDetail(id);
  }

  @Post(":id/query")
  @RequirePermission(PERMISSIONS.paymentOperate)
  async query(@Param("id") id: string, @AdminUser() admin: AdminUserType) {
    const view = await this.orders.query({
      orderId: id,
      actor: { kind: "admin", adminId: admin.id },
    });
    return {
      order: { id: view.orderId, status: view.displayStatus },
      view,
    };
  }

  @Post(":id/close")
  @RequirePermission(PERMISSIONS.paymentOperate)
  async close(@Param("id") id: string, @AdminUser() admin: AdminUserType) {
    const view = await this.orders.close({
      orderId: id,
      actor: { kind: "admin", adminId: admin.id },
    });
    return { order: { id: view.orderId, status: view.displayStatus }, view };
  }
}

