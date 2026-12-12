import { IsString, Length, Matches } from 'class-validator';
import { PHONE_PATTERN } from '../phone';

export class SmsLoginDto {
  @IsString()
  @Matches(PHONE_PATTERN, { message: '手机号格式不正确' })
  phone: string;

  @IsString()
  @Length(6, 6, { message: '请输入 6 位验证码' })
  code: string;
}
