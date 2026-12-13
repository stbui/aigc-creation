import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { RequireAllPermissions, RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { sendCsv } from '../../common/csv-response';
import { AdminCommercePaymentService } from './payment-admin.service';
import { AdminPaymentListQueryDto } from '../dto/commerce.dto';

/** 交易后台 · 支付流水 (B-45)。导出即把用户数据带出系统，另需 data.export。 */
@Controller('admin')
export class AdminCommercePaymentsController {
  constructor(private readonly paymentAdmin: AdminCommercePaymentService) {}

  // ── 支付流水 (B-45) ─────────────────────────────────────────────

  @Get("payments")
  @RequirePermission(PERMISSIONS.paymentRead)
  payments(@Query() query: AdminPaymentListQueryDto) {
    return this.paymentAdmin.listPayments({
      status: query.status,
      pageSize: query.pageSize,
      from: query.from,
      to: query.to,
    });
  }

  /** 支付流水导出 (CSV)。同订单导出：必须直接写文件流，不能走统一信封 */
  @Get("payments/export")
  @RequireAllPermissions(PERMISSIONS.paymentRead, PERMISSIONS.dataExport)
  async exportPayments(@Res() res: Response, @Query() query: AdminPaymentListQueryDto) {
    const csv = await this.paymentAdmin.exportPayments({
      status: query.status,
      from: query.from,
      to: query.to,
    });
    sendCsv(res, "payments", csv);
  }
}
