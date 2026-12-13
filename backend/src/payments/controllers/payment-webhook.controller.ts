import { Body, Controller, Get, Post, Query, RawBodyRequest, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PaymentNotificationService } from '../payment-notification.service';
import type { PaymentProviderId } from '../adapters/types';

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
