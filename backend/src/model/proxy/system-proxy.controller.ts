/**
 * 系统渠道中转入口：`ANY /api/v1/ai/system/:channelId/*path`（显式入口，路径里带渠道 id）。
 *
 * 为什么用 `@All` + 原始 `@Res()`：中转要原样透传上游状态码、`text/event-stream`
 * 与二进制响应体，而全局 `ResponseInterceptor` 会把返回值包成
 * `{code,data,message}`。拿到原始响应对象后由 service 自行结束连接，
 * 与参考实现的 `c.Writer` 直写等价（见 `proxy.http.ts` 顶部说明）。
 *
 * 短路径入口（`/:channelId/*path`）见 short-proxy.controller.ts。
 */

import { All, Controller, Param, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfigValues } from '../../config/env.validation';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { RateLimit } from '../../common/rate-limit.guard';
import { SystemProxyService } from './system-proxy.service';
import { relaySystem, SYSTEM_RATE_LIMIT, wildcardPath } from './system-proxy.relay';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class SystemProxyController {
  constructor(
    private readonly config: ConfigService<AppConfigValues, true>,
    private readonly proxy: SystemProxyService,
  ) {}

  /** 显式入口：`/ai/system/:channelId/...` */
  @All('system/:channelId/*path')
  @RateLimit({
    scope: 'user',
    name: 'proxy-system',
    limitEnv: 'MODEL_PROXY_SYSTEM_RATE_LIMIT',
    ...SYSTEM_RATE_LIMIT,
  })
  async relay(
    @Param('channelId') channelId: string,
    @Req() req: Request & { user?: { id: string } },
    @Res() res: Response,
  ): Promise<void> {
    await relaySystem(this.config, this.proxy, req, res, channelId, wildcardPath(req.params.path));
  }
}
