import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { AdminUser, RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { OrderService } from '../../orders/order.service';
import { AdminSettingsService } from '../settings.service';
import { AdminCommerceOrderService } from './order-admin.service';
import {
  AdminOrderListQueryDto,
  MarkPaidDto,
  OrderBatchDto,
  RefundConfirmDto,
  RefundDto,
} from '../dto/commerce.dto';

/**
 * 交易后台 · 订单 (B-39~B-44)。
 *
 * 权限点分离: order.read / order.delete / order.mark_paid / order.refund。
 * 退款规则在提交这一刻从设置里读出并冻结，判定逻辑留在订单域
 * (OrderService.refund)，C 端自助退款接同一套服务时不会漏规则。
 */
@Controller('admin')
export class AdminCommerceOrdersController {
  constructor(
    private readonly orders: OrderService,
    private readonly orderAdmin: AdminCommerceOrderService,
    private readonly settings: AdminSettingsService,
  ) {}

  // ── 订单 (B-39~B-44) ─────────────────────────────────────────────

  /**
   * 订单列表。
   *
   * 支持 orderNo / email / status / channel / 时间范围 过滤:
   * 客服拿着"用户邮箱 + 大概日期"来问，是最高频的排障入口。
   */
  @Get("orders")
  @RequirePermission(PERMISSIONS.orderRead)
  orderList(@Query() query: AdminOrderListQueryDto) {
    return this.orderAdmin.listOrders(query);
  }

  /** 订单详情 (B-41): 明细 / 支付 / 退款 / 券 / 会员套餐一次取全 */
  @Get("orders/:id")
  @RequirePermission(PERMISSIONS.orderRead)
  orderDetail(@Param("id") id: string) {
    return this.orderAdmin.orderDetail(id);
  }

  /**
   * 删除订单。仅允许没有支付/退款/积分/会员/发票/对账/工单关联的
   * 待支付或已取消订单；已支付订单保留并走退款流程。
   */
  @Delete("orders/:id")
  @RequirePermission(PERMISSIONS.orderDelete)
  deleteOrder(@Param("id") id: string) {
    return this.orderAdmin.deleteOrder(id);
  }

  /** 手工核销 (B-42): 标记已支付 */
  @Post("orders/:id/mark-paid")
  @RequirePermission(PERMISSIONS.orderMarkPaid)
  async markPaid(
    @Param("id") id: string,
    @Body() dto: MarkPaidDto,
    @AdminUser() actor: AdminUser,
  ) {
    const order = await this.orderAdmin.orderDetail(id);
    return this.orders.markPaid({
      orderId: id,
      userId: order.userId,
      payTransactionId: `MANUAL-${actor.id}-${Date.now()}`,
      channel: "manual",
      note: dto?.note?.trim() || undefined,
    });
  }

  /**
   * 批量核销（B7）。
   *
   * 权限直接用 `order.mark_paid`（本端点只有一个动作，静态装饰器足够）。
   * 逐条返回结果：40 笔里有一笔已退款、两笔已被渠道回调核销，
   * 运营需要知道具体是哪几笔、为什么。
   */
  @Post("orders/batch")
  @RequirePermission(PERMISSIONS.orderMarkPaid)
  batchMarkPaid(@Body() dto: OrderBatchDto, @AdminUser() actor: AdminUser) {
    return this.orderAdmin.batchMarkPaid(dto.ids, actor.id);
  }

  /**
   * 退款 (B-43 + B8 规则): 按批次剩余量扣回。
   *
   * 规则（时间窗 / 可退比例 / 是否允许已消耗积分退款）在提交这一刻从设置里
   * 读出并冻结, 交给 `OrderService.refund` 判定 —— 判定逻辑留在订单域,
   * 这样将来 C 端自助退款接同一套服务时不会漏规则。
   */
  @Post("orders/:id/refund")
  @RequirePermission(PERMISSIONS.orderRefund)
  async refund(
    @Param("id") id: string,
    @Body() dto: RefundDto,
    @AdminUser() actor: AdminUser,
  ) {
    const rules = await this.settings.refundRules();
    return this.orders.refund({
      orderId: id,
      amountCents: dto.amountCents,
      reason: dto.reason,
      operatorId: actor.id,
      rules,
    });
  }

  /**
   * 异步退款人工核销。
   *
   * 渠道返回 PROCESSING 后，订单与积分都保持未变；运营在商户后台确认最终
   * 结果后调用本接口。成功会原子扣回积分并推进订单，失败则只关闭退款单。
   */
  @Post("orders/:id/refunds/:refundId/confirm")
  @RequirePermission(PERMISSIONS.orderRefund)
  confirmRefund(
    @Param("id") id: string,
    @Param("refundId") refundId: string,
    @Body() dto: RefundConfirmDto,
    @AdminUser() actor: AdminUser,
  ) {
    return this.orders.confirmRefund({
      orderId: id,
      refundId,
      outcome: dto.outcome,
      providerRefundId: dto.providerRefundId,
      reason: dto.reason,
      operatorId: actor.id,
    });
  }
}
