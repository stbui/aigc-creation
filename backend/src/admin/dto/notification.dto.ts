import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  Matches,
  IsString,
  MaxLength,
} from 'class-validator';

/** 全站公告 */
export class BroadcastDto {
  @IsString()
  @IsNotEmpty({ message: '请填写公告标题' })
  @MaxLength(80)
  title: string;

  @IsString()
  @IsNotEmpty({ message: '请填写公告正文' })
  @MaxLength(2000)
  body: string;

  /** 站内相对路径，如 /packages；留空表示不可点 */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  link?: string;

  /** 默认只发站内；运营明确勾选后才逐人发送活动邮件。 */
  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;
}

/** 测试邮件收件人 */
export class TestEmailDto {
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  @MaxLength(200)
  to: string;
}

/** 测试短信收件号码 */
export class TestSmsDto {
  @IsString()
  @Matches(/^\+?[0-9]{5,20}$/, { message: '请输入有效的手机号码' })
  to: string;
}

/** 新建 / 更新通知模板 */
export class UpsertTemplateDto {
  @IsString()
  @IsNotEmpty({ message: '请填写模板编码' })
  @MaxLength(60)
  code: string;

  @IsIn(['inapp', 'email', 'sms'], { message: '未知的通道' })
  channel: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subject?: string;

  @IsString()
  @IsNotEmpty({ message: '请填写模板正文' })
  @MaxLength(2000)
  body: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
