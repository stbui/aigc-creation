import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  RawBodyRequest,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { isIP } from 'node:net';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { SettingsService } from '../common/settings.service';
import { SettingImageService } from '../common/setting-image.service';
import { PaymentOrderService } from './payment-order.service';
import { PaymentConfigService } from './payment-config.service';
import { PaymentNotificationService } from './payment-notification.service';
import {
  VISIBLE_PAYMENT_METHODS,
  type VisiblePaymentMethod,
  type PaymentProviderId,
} from './adapters/types';

export class CreateIntentDto {
  /** C 端可选支付方式。多个可用方式时必传。 */
  @IsOptional()
  @IsString()
  @IsIn(VISIBLE_PAYMENT_METHODS, { message: '支付方式只支持 alipay / wechat' })
  @MaxLength(32)
  providerId?: VisiblePaymentMethod;
}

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

/**
 * 支付渠道规范回调路由。
 *
 * URL 刻意不携带 configId：服务端会按明文订单号（微信则先解密）反查该订单
 * 历史 Payment 引用的配置版本。
 *
 * 响应由渠道协议决定（纯文本 / JSON），用 @Res 直接写，不走统一信封。
 */
@Controller('payment')
export class PaymentWebhookController {
  constructor(private readonly notifications: PaymentNotificationService) {}

  @Get('webhook/easypay')
  easypayGet(
    @Query() query: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    return this.handleGet('epay', query, req, res);
  }

  @Post('webhook/easypay')
  easypayPost(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    return this.handlePost('epay', req, body, res);
  }

  @Post('webhook/alipay')
  alipayPost(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    return this.handlePost('alipay', req, body, res);
  }

  @Post('webhook/wxpay')
  wxpayPost(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    return this.handlePost('wechat', req, body, res);
  }

  @Post('webhook/stripe')
  stripePost(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    return this.handlePost('stripe', req, body, res);
  }

  private async handleGet(
    providerId: PaymentProviderId,
    query: Record<string, unknown>,
    req: Request,
    res: Response,
  ): Promise<void> {
    const body = query ?? {};
    const ack = await this.notifications.ingestCanonical({
      providerId,
      headers: req.headers as Record<string, string | string[] | undefined>,
      rawBody: Buffer.from(JSON.stringify(body)),
      body,
    });
    writeAck(res, ack);
  }

  private async handlePost(
    providerId: PaymentProviderId,
    req: RawBodyRequest<Request>,
    body: Record<string, unknown>,
    res: Response,
  ): Promise<void> {
    const rawBody = req.rawBody
      ? req.rawBody
      : Buffer.from(typeof body === 'object' && body !== null ? JSON.stringify(body) : '');
    const ack = await this.notifications.ingestCanonical({
      providerId,
      headers: req.headers as Record<string, string | string[] | undefined>,
      rawBody,
      body: body ?? {},
    });
    writeAck(res, ack);
  }
}

/**
 * 支付渠道回调的应答必须原样返回渠道要求的 status / body / contentType，
 * 不能走统一响应信封（渠道验签与重试逻辑依赖原始应答字节）。
 */
function writeAck(
  res: Response,
  ack: { status: number; body: string; contentType: string },
): void {
  res.status(ack.status);
  res.setHeader('Content-Type', ack.contentType);
  res.send(ack.body);
}

/** ZPay 要求 clientip 必须来自服务端可验证的请求上下文，不能信任请求体。 */
export function normalizeClientIp(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  const candidate = value.startsWith('::ffff:') ? value.slice(7) : value;
  return isIP(candidate) ? candidate : undefined;
}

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
