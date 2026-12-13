import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../../common/current-user.decorator';
import { SettingsService } from '../../common/settings.service';
import { SettingImageService } from '../../common/setting-image.service';
import { PaymentOrderService } from '../payment-order.service';
import { PaymentConfigService } from '../payment-config.service';
import { normalizeClientIp } from '../../common/request-context';
import { CreateIntentDto } from '../dto/payment-intent.dto';

/**
 * C 端支付接口。
 *
 * 渠道回调不在此控制器：统一走 `PaymentWebhookController` 的
 * `/payment/webhook/*` 规范地址，URL 不携带 configId。
 */
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly orders: PaymentOrderService,
    private readonly configs: PaymentConfigService,
    private readonly settings: SettingsService,
    private readonly settingImages: SettingImageService,
  ) {}

  /**
   * C 端支付设置：默认币种 + 该币种下可用渠道。
   *
   * 公开接口：商品页/结算页在登录前就要按默认币种排序与过滤。
   * 不返回任何凭据；渠道字段由 PaymentConfigService 的公开视图裁剪。
   */
  @Get('settings')
  async settingsView() {
    const rules = await this.settings.paymentRules();
    const currency = await this.settings.get<string>('payment.defaultCurrency');
    const target = this.configs.normalizeCurrency(String(currency || 'CNY'));
    const providers = rules.enabled
      ? await this.configs.availableVisible(target)
      : [];
    return {
      enabled: rules.enabled,
      defaultCurrency: target,
      providers,
      helpImage: (await this.settingImages.displayUrl(rules.helpImage)) ?? '',
      helpText: rules.helpText,
    };
  }

  /** 可选支付渠道（按订单币种或指定币种过滤） */
  @Get('providers')
  @UseGuards(JwtAuthGuard)
  async providers(@Query('currency') currency?: string) {
    const target = this.configs.normalizeCurrency(currency);
    const rules = await this.settings.paymentRules();
    const items = rules.enabled
      ? await this.configs.availableVisible(target)
      : [];
    return { items, total: items.length, page: 1, pageSize: items.length };
  }

  /** 发起支付：返回跳转地址或二维码内容 */
  @Post(':orderId/intent')
  @UseGuards(JwtAuthGuard)
  createIntent(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateIntentDto,
    @Req() req: Request,
  ) {
    const userAgent = req.headers['user-agent'];
    return this.orders.createIntent({
      orderId,
      userId: user.id,
      providerId: dto.providerId,
      clientIp: normalizeClientIp(req.ip || req.socket?.remoteAddress),
      clientUserAgent: Array.isArray(userAgent) ? userAgent[0] : userAgent,
    });
  }

  /** 支付状态轮询 */
  @Get(':orderId/status')
  @UseGuards(JwtAuthGuard)
  status(@Param('orderId') orderId: string, @CurrentUser() user: AuthUser) {
    return this.orders.query({ orderId, actor: { kind: 'user', userId: user.id } });
  }

  /** 主动查单（刷新动作，不是状态变更） */
  @Post(':orderId/query')
  @UseGuards(JwtAuthGuard)
  query(@Param('orderId') orderId: string, @CurrentUser() user: AuthUser) {
    return this.orders.query({
      orderId,
      actor: { kind: 'user', userId: user.id },
      force: true,
    });
  }
}
