import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { OrderService } from './order.service';
import { CreateOrderDto, OrderListQueryDto, SandboxPayDto } from './dto';

/**
 * C 端订单接口。
 *
 * 订单归属当前用户, 任何跨用户访问返回 403 —— 不靠前端隐藏。
 */
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrderService) {}

  /** 幂等下单。券与活动不叠加, 取更优者 (admin-detailed-design.md §12.6) */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    // 互斥与空单校验在 OrderService.create 内: 判断是业务规则, controller 只做 DTO 映射
    return this.orders.create({
      userId: user.id,
      idempotencyKey: dto.idempotencyKey,
      ...(dto.membershipPlanId
        ? { membershipPlanId: dto.membershipPlanId }
        : { items: [{ productId: dto.productId!, quantity: dto.quantity ?? 1 }] }),
      couponCode: dto.couponCode ?? null,
      campaignIds: dto.campaignIds,
    });
  }

  /** 我的订单（limit/offset 分页，返回 total 与各状态计数） */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: OrderListQueryDto) {
    return this.orders.listByUser(user.id, query.limit ?? 20, query.offset ?? 0);
  }

  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.detail(id, user.id);
  }

  /**
   * 沙箱支付 (M8)。
   *
   * 前端据scenario 决定演示哪种结果: 成功 / 失败 / 超时。
   * 真实通道 (M15) 上线后此端点废弃, 改走渠道回调。
   */
  @Post(':id/pay')
  pay(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SandboxPayDto,
  ) {
    return this.orders.sandboxPay({ orderId: id, userId: user.id, scenario: dto.scenario });
  }
}
