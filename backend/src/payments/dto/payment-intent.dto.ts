/** C 端支付入参 DTO。 */
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { VISIBLE_PAYMENT_METHODS, type VisiblePaymentMethod } from '../adapters/types';

export class CreateIntentDto {
  /** C 端可选支付方式。多个可用方式时必传。 */
  @IsOptional()
  @IsString()
  @IsIn(VISIBLE_PAYMENT_METHODS, { message: '支付方式只支持 alipay / wechat' })
  @MaxLength(32)
  providerId?: VisiblePaymentMethod;
}
