/** C 端会员入参 DTO。 */
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * 开通 / 续期会员。
 *
 * `orderId` **必填**: 会员与月度积分是花钱买的权益, 只能由「已支付且未兑换」的
 * 订单触发。此前它是可选的, 于是任何登录用户调一次接口就能白拿会员。
 * 正常流程是先 `POST /orders { membershipPlanId }` 再支付, 支付成功时
 * `OrderService` 会自动激活 —— 前端一般**不需要**主动调这个接口。
 */
export class SubscribeDto {
  @IsString()
  @IsNotEmpty({ message: '请选择会员套餐' })
  planId!: string;

  @IsString()
  @IsNotEmpty({ message: '缺少已支付订单, 不能开通会员' })
  orderId!: string;
}
