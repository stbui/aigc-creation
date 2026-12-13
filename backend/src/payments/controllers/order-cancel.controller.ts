import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../../common/current-user.decorator';
import { PaymentOrderService } from '../payment-order.service';

/**
 * 用户取消未支付订单。
 *
 * 独立成 controller 而不是塞回 `OrdersController`：取消订单现在必须**先向
 * 渠道查单**（渠道可能已经收了钱），这条链路依赖支付域；让订单域反向依赖
 * 支付域会形成循环。路由仍是 `POST /orders/:id/cancel`，对前端无感。
 */
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderCancelController {
  constructor(private readonly orders: PaymentOrderService) {}

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.close({ orderId: id, actor: { kind: 'user', userId: user.id } });
  }
}
