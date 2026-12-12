import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfigValues } from '../../config/env.validation';
import { SettingsService } from '../../common/settings.service';
import type { DeliveryResult } from '../channel.types';
import type { SmsProvider } from './sms.provider';
import { ConsoleSmsProvider } from './console-sms.provider';
import { HttpSmsProvider } from './http-sms.provider';
import { AliyunSmsProvider } from './aliyun-sms.provider';
import type { OutboxOptions } from '../console-outbox';

export interface SmsChannelStatus {
  provider: string;
  delivers: boolean;
  sign: string;
  configured: boolean;
}

/**
 * 阿里云短信端点。
 *
 * 不传地域（或 cn-hangzhou）时走中心域名 `dysmsapi.aliyuncs.com`；
 * 其他地域（如 ap-southeast-1）用 `dysmsapi.<region>.aliyuncs.com`。
 * 这里只接受地域 id 形式，不接收任意 URL —— 一个可写的端点会变成
 * 「把验证码发到别人的服务器」的入口。
 */
function aliyunSmsEndpoint(region: string): string {
  if (!region || region === 'cn-hangzhou') return 'https://dysmsapi.aliyuncs.com/';
  // 只认地域 id（ap-southeast-1 这类），不认任意字符串 —— 防止把验证码发去别处
  if (!/^[a-z0-9-]+$/.test(region)) {
    throw new Error(`短信地域 ID 取值非法（应为地域 id，如 ap-southeast-1）：${region}`);
  }
  return `https://dysmsapi.${region}.aliyuncs.com/`;
}

/**
 * 短信门面 —— 依据后台 `sms.provider` 设置选实现：
 *   console（默认）/ http（通用网关）/ aliyun（阿里云 SendSms）。
 *
 * 与 EmailService 同构：填了 `http` 但缺 URL、或填了 `aliyun` 但缺
 * AccessKey/模板号 → 告警 + 回落控制台，`status()` 如实报告 `delivers: false`。
 * 回落而不是启动失败：短信是可选中通道，但「以为在发、其实没发」必须看得见。
 */
@Injectable()
export class SmsService implements OnModuleInit {
  private readonly logger = new Logger(SmsService.name);
  private readonly outboxOptions: OutboxOptions;

  constructor(
    private readonly settings: SettingsService,
    private readonly config: ConfigService<AppConfigValues, true>,
  ) {
    this.outboxOptions = {
      isProduction: this.config.get<string>('app.env') === 'production',
      logDir: this.config.get<string>('log.dir') || 'logs',
    };
  }

  async onModuleInit(): Promise<void> {
    try {
      const status = await this.status();
      if (status.delivers) this.logger.log(`短信通道: ${status.provider}（真实投递）`);
      else this.logger.warn(`短信通道: ${status.provider}（不会真实投递）`);
    } catch (error) {
      this.logger.warn(`短信通道状态读取失败: ${(error as Error).message}`);
    }
  }

  async status(): Promise<SmsChannelStatus> {
    const { provider, misconfigured } = await this.resolveConfig();
    return {
      provider: provider.name,
      delivers: provider.delivers,
      sign: provider.sign,
      configured: !misconfigured,
    };
  }

  async send(message: { to: string; code: string; text: string }): Promise<DeliveryResult> {
    /*
     * 生产环境不允许「以为在发、其实没发」。
     * 填了真实通道但凭据不全时构造函数会回落 console —— 开发档保留这层便利
     * (验证码落 logs/outbox 可查), 生产档则直接判投递失败, 让调用方如实报错。
     */
    const { provider, misconfigured } = await this.resolveConfig();
    if (misconfigured && this.config.get<string>('app.env') === 'production') {
      const error = '短信通道配置不完整（已回落 console），生产环境拒绝假装投递';
      this.logger.error(`${error}: ${message.to.slice(0, 3)}****`);
      return { ok: false, provider: provider.name, delivered: false, error };
    }
    try {
      const result = await provider.send(message);
      if (!result.ok) {
        this.logger.error(
          `短信投递失败 provider=${result.provider} to=${message.to.slice(0, 3)}**** error=${result.error}`,
        );
      }
      return result;
    } catch (err) {
      this.logger.error(`短信通道异常 provider=${provider.name}: ${(err as Error).message}`);
      return {
        ok: false,
        provider: provider.name,
        delivered: false,
        error: (err as Error).message,
      };
    }
  }

  /** 后台测试短信。使用固定测试码，避免把业务验证码写入测试请求。 */
  async sendTestSms(to: string): Promise<DeliveryResult> {
    const { provider } = await this.resolveConfig();
    return this.send({
      to,
      code: '123456',
      text: `【${provider.sign}】这是一条来自货觉AI后台的测试短信，验证码 123456。`,
    });
  }

  /** 登录验证码短信。正文不带任何账号信息，只说明用途与时效 */
  async sendLoginCode(params: {
    to: string;
    code: string;
    expiresMinutes: number;
  }): Promise<DeliveryResult> {
    return this.send({
      to: params.to,
      code: params.code,
      text:
        `【${(await this.resolveConfig()).provider.sign}】验证码 ${params.code}，${params.expiresMinutes} 分钟内有效。` +
        '请勿转告他人，如非本人操作请忽略。',
    });
  }

  private async resolveConfig(): Promise<{ provider: SmsProvider; misconfigured: boolean }> {
    const all = await this.settings.getAll();
    const text = (value: unknown, fallback = '') => String(value ?? fallback).trim();
    const sign = text(all['sms.sign'], '货觉AI');
    const wanted = text(all['sms.provider'], 'console').toLowerCase();
    const apiUrl = text(all['sms.apiUrl']);
    const apiKey = await this.settings.getSecret('sms.apiKey');
    const template = text(all['sms.template']);

    if (wanted === 'http' && apiUrl) {
      return {
        provider: new HttpSmsProvider(apiUrl, apiKey, sign, template),
        misconfigured: false,
      };
    }
    if (wanted === 'aliyun') {
      const [accessKeyId, accessKeySecret] = await Promise.all([
        this.settings.getSecret('sms.aliyunAccessKeyId'),
        this.settings.getSecret('sms.aliyunAccessKeySecret'),
      ]);
      const signName = text(all['sms.aliyunSignName']);
      const templateCode = text(all['sms.aliyunTemplateCode']) || template;
      const region = text(all['sms.aliyunRegion']);
      if (accessKeyId && accessKeySecret && templateCode) {
        return {
          provider: new AliyunSmsProvider(
            accessKeyId,
            accessKeySecret,
            signName || sign,
            templateCode,
            aliyunSmsEndpoint(region),
            region || undefined,
          ),
          misconfigured: false,
        };
      }
      return {
        provider: new ConsoleSmsProvider(
          sign,
          this.outboxOptions,
          !this.outboxOptions.isProduction,
        ),
        misconfigured: true,
      };
    }
    return {
      provider: new ConsoleSmsProvider(sign, this.outboxOptions, !this.outboxOptions.isProduction),
      misconfigured: wanted === 'http',
    };
  }
}
