import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  AdminUser,
  RequirePermission,
  type AdminUser as AdminUserType,
} from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { PaymentExceptionService } from '../../payments/payment-exception.service';
import {
  PaymentExceptionCloseDto,
  PaymentExceptionConfirmRefundDto,
  PaymentExceptionListQueryDto,
} from '../dto/payment-admin.dto';

/**
 * 支付异常补偿单。
 *
 * 对账差异和退款失败不能只停留在某次运行明细里；这张工作台负责把真实资金
 * 差异交给财务认领、重试或人工结案。状态变更必须保留业务处置原因。
 */
@Controller("admin/payments/exceptions")
export class AdminPaymentExceptionsController {
  constructor(private readonly exceptions: PaymentExceptionService) {}

  @Get()
  @RequirePermission(PERMISSIONS.paymentRead)
  list(@Query() query: PaymentExceptionListQueryDto) {
    return this.exceptions.list(query);
  }

  @Get(":id")
  @RequirePermission(PERMISSIONS.paymentRead)
  detail(@Param("id") id: string) {
    return this.exceptions.get(id);
  }

  @Post(":id/claim")
  @RequirePermission(PERMISSIONS.financeReconcile)
  claim(@Param("id") id: string, @AdminUser() admin: AdminUserType) {
    return this.exceptions.claim(id, admin.id);
  }

  @Post(":id/retry-refund")
  @RequirePermission(PERMISSIONS.financeReconcile)
  retryRefund(@Param("id") id: string, @AdminUser() admin: AdminUserType) {
    return this.exceptions.retryAutoRefund(id, admin.id);
  }

  @Post(":id/confirm-refund")
  @RequirePermission(PERMISSIONS.financeReconcile)
  confirmRefund(
    @Param("id") id: string,
    @Body() dto: PaymentExceptionConfirmRefundDto,
    @AdminUser() admin: AdminUserType,
  ) {
    return this.exceptions.confirmAutoRefund(id, admin.id, {
      outcome: dto.outcome,
      providerRefundId: dto.providerRefundId,
      reason: dto.reason,
    });
  }

  @Post(":id/close")
  @RequirePermission(PERMISSIONS.financeReconcile)
  close(
    @Param("id") id: string,
    @Body() dto: PaymentExceptionCloseDto,
    @AdminUser() admin: AdminUserType,
  ) {
    return this.exceptions.close(id, admin.id, dto.resolution);
  }
}
