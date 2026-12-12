import { Body, Controller, Get, Post } from '@nestjs/common';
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
import { RequirePermission } from './admin.decorator';
import { PERMISSIONS } from './permissions';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../channels/email/email.service';
import { SmsService } from '../channels/sms/sms.service';

class BroadcastDto {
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

class TestEmailDto {
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  @MaxLength(200)
  to: string;
}

class TestSmsDto {
  @IsString()
  @Matches(/^\+?[0-9]{5,20}$/, { message: '请输入有效的手机号码' })
  to: string;
}

class UpsertTemplateDto {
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

/**
 * 后台站内消息：全站广播 + 模板管理。
 *
 * 广播是**不可撤回**的写扩散（每个活跃用户一行）；
 * 模板改动影响所有后续通知，因此两者都使用独立写权限。
 */
@Controller('admin/notifications')
export class AdminNotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly email: EmailService,
    private readonly sms: SmsService,
  ) {}

  /**
   * 邮件 / 短信通道的真实生效状态。
   *
   * 这两个通道「填了真实 provider 但缺凭据」时会**静默回落 console**（告警在
   * 启动日志里，跑起来之后没人再看）。没有这条只读接口，运营无法判断一封
   * 验证码邮件是不是真的发出去了 —— 页面只能猜。
   *
   * 只回 provider / delivers / configured 与展示用的发信地址或签名，
   * **不含任何凭据**。
   */
  @Get('channels')
  @RequirePermission(PERMISSIONS.messageWrite)
  async channels() {
    // 两个通道互不依赖，并行解析运行时配置
    const [email, sms] = await Promise.all([this.email.status(), this.sms.status()]);
    return { email, sms };
  }

  @Post('broadcast')
  @RequirePermission(PERMISSIONS.messageWrite)
  broadcast(@Body() dto: BroadcastDto) {
    return this.notifications.broadcast(dto.title, dto.body, dto.link, dto.sendEmail ?? false);
  }

  /** 用当前运行时配置发送一封真实测试邮件，验证发件地址与凭据。 */
  @Post('email/test')
  @RequirePermission(PERMISSIONS.messageWrite)
  testEmail(@Body() dto: TestEmailDto) {
    return this.email.sendTestEmail(dto.to);
  }

  /** 用当前运行时配置发送测试短信，验证签名、模板与服务商凭据。 */
  @Post('sms/test')
  @RequirePermission(PERMISSIONS.messageWrite)
  testSms(@Body() dto: TestSmsDto) {
    return this.sms.sendTestSms(dto.to);
  }

  @Get('templates')
  @RequirePermission(PERMISSIONS.messageWrite)
  templates() {
    return this.notifications.templates();
  }

  @Post('templates')
  @RequirePermission(PERMISSIONS.messageWrite)
  upsertTemplate(@Body() dto: UpsertTemplateDto) {
    return this.notifications.upsertTemplate({
      code: dto.code,
      channel: dto.channel,
      subject: dto.subject,
      body: dto.body,
      enabled: dto.enabled,
    });
  }
}
